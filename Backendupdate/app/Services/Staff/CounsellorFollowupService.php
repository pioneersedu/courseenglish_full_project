<?php

namespace App\Services\Staff;

use App\Models\CounsellorFollowup;
use App\Models\CounsellorFollowupEvent;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Quotation;
use App\Models\User;
use App\Support\BookingStatus;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CounsellorFollowupService
{
    /** @var list<string> */
    public const TRACKED_FIELDS = [
        'student_user_id',
        'assigned_to',
        'student_type',
        'leads',
        'status',
        'name',
        'phone',
        'email',
        'student_source_id',
        'school_name',
        'start_date',
        'weeks',
        'end_date',
        'notes',
        'discount_pay_note',
        'student_picked_quote',
        'confirmed_price_accommodation',
        'sent_initial_pay_to_team',
        'confirm_initial_pay_to_school',
        'sent_confirmation_visa_to_student',
        'sent_visa_to_school',
        'sent_full_pay_to_team',
        'sent_flight_details_to_school',
        'confirm_full_pay_to_school',
        'sent_final_accommodation_to_student',
        'pickup_followup_2_days_before',
        'student_started',
        'paid_to_student',
        'want_to_extend',
    ];

    public function __construct(
        private readonly StaffStudentService $studentService,
    ) {
    }

    public function userCanAccess(User $user, CounsellorFollowup $followup): bool
    {
        if (in_array($user->role, ['admin', 'team'], true) || $user->hasAnyRole(['admin', 'team'])) {
            return true;
        }

        return $user->hasRole('counsellor') && (int) $followup->assigned_to === (int) $user->id;
    }

    public function paginate(Request $request, ?int $assignedTo = null, bool $adminScope = false): LengthAwarePaginator
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));
        $studentType = trim((string) $request->query('student_type', ''));
        $leads = trim((string) $request->query('leads', ''));
        $sourceId = (int) $request->query('student_source_id', 0);
        $assigneeFilter = (int) $request->query('assigned_to', 0);
        $activeOnly = $request->boolean('active_only');
        $inactiveOnly = $request->boolean('inactive_only');
        $updatedFrom = trim((string) $request->query('updated_from', ''));
        $updatedTo = trim((string) $request->query('updated_to', ''));
        $sortBy = trim((string) $request->query('sort_by', 'last_update'));
        $sortDir = strtolower(trim((string) $request->query('sort_dir', 'desc'))) === 'asc'
            ? 'asc'
            : 'desc';

        $query = CounsellorFollowup::query()
            ->with(['studentSource', 'assignee', 'student'])
            ->when(! $adminScope && $assignedTo, fn ($q) => $q->where('assigned_to', $assignedTo))
            ->when($adminScope && $assigneeFilter > 0, fn ($q) => $q->where('assigned_to', $assigneeFilter))
            ->when($status !== '' && CounsellorFollowupStatus::isValid($status), fn ($q) => $q->where('status', $status))
            ->when($studentType !== '' && in_array($studentType, CounsellorFollowupEnums::STUDENT_TYPES, true), fn ($q) => $q->where('student_type', $studentType))
            ->when($leads !== '' && in_array($leads, CounsellorFollowupEnums::LEADS, true), fn ($q) => $q->where('leads', $leads))
            ->when($sourceId > 0, fn ($q) => $q->where('student_source_id', $sourceId))
            ->when($activeOnly, fn ($q) => $q->whereNotIn('status', CounsellorFollowupStatus::TERMINAL))
            ->when($inactiveOnly, fn ($q) => $q->whereIn('status', CounsellorFollowupStatus::TERMINAL))
            ->when($updatedFrom !== '', fn ($q) => $q->whereDate('updated_at', '>=', $updatedFrom))
            ->when($updatedTo !== '', fn ($q) => $q->whereDate('updated_at', '<=', $updatedTo))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('school_name', 'like', "%{$search}%");
                });
            });

        $this->applyFollowupListSort($query, $sortBy, $sortDir);
        $query->orderByDesc('id');

        $perPage = max(1, min(100, (int) $request->query('per_page', 25)));

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * Sort list columns using the same effective values the UI displays.
     * Start date falls back to nearest open booking start when follow-up has no confirmed period.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<\App\Models\CounsellorFollowup>  $query
     */
    private function applyFollowupListSort($query, string $sortBy, string $sortDir): void
    {
        $dir = $sortDir === 'asc' ? 'asc' : 'desc';
        $table = (new CounsellorFollowup)->getTable();
        $excluded = "'".BookingStatus::CANCELLED."','".BookingStatus::REJECTED."'";
        // Explicit KSA calendar day (not MySQL CURDATE / server TZ).
        $today = "'".Carbon::now('Asia/Riyadh')->toDateString()."'";

        if ($sortBy === 'start_date') {
            // Mirrors nearestOpenBookingStartDatesByStudent + confirmed start_date display.
            $effectiveStart = "COALESCE(
                {$table}.start_date,
                (
                    SELECT MIN(b.start_date) FROM (
                        SELECT lcb.start_date
                        FROM language_course_bookings lcb
                        WHERE lcb.user_id = {$table}.student_user_id
                          AND lcb.start_date IS NOT NULL
                          AND lcb.status NOT IN ({$excluded})
                          AND lcb.start_date >= {$today}
                        UNION ALL
                        SELECT ocb.start_date
                        FROM online_course_bookings ocb
                        WHERE ocb.user_id = {$table}.student_user_id
                          AND ocb.start_date IS NOT NULL
                          AND ocb.status NOT IN ({$excluded})
                          AND ocb.start_date >= {$today}
                    ) b
                ),
                (
                    SELECT MAX(b.start_date) FROM (
                        SELECT lcb.start_date
                        FROM language_course_bookings lcb
                        WHERE lcb.user_id = {$table}.student_user_id
                          AND lcb.start_date IS NOT NULL
                          AND lcb.status NOT IN ({$excluded})
                          AND lcb.start_date < {$today}
                        UNION ALL
                        SELECT ocb.start_date
                        FROM online_course_bookings ocb
                        WHERE ocb.user_id = {$table}.student_user_id
                          AND ocb.start_date IS NOT NULL
                          AND ocb.status NOT IN ({$excluded})
                          AND ocb.start_date < {$today}
                    ) b
                )
            )";

            $query->orderByRaw("({$effectiveStart}) IS NULL")
                ->orderByRaw("({$effectiveStart}) {$dir}");

            return;
        }

        if ($sortBy === 'end_date') {
            $query->orderByRaw("{$table}.end_date IS NULL")
                ->orderBy("{$table}.end_date", $dir);

            return;
        }

        // Default / last_update: newest → oldest when desc.
        $effectiveUpdate = "COALESCE({$table}.last_update_at, {$table}.updated_at)";
        $query->orderByRaw("({$effectiveUpdate}) IS NULL")
            ->orderByRaw("({$effectiveUpdate}) {$dir}");
    }

    /** @param array<string, mixed> $data */
    public function create(User $actor, array $data): CounsellorFollowup
    {
        return DB::transaction(function () use ($actor, $data) {
            $payload = $this->normalizePayload($data, true);
            $payload['created_by'] = $actor->id;
            $payload['assigned_to'] = $payload['assigned_to'] ?? $actor->id;
            $payload['last_update_at'] = $payload['last_update_at'] ?? now();

            $followup = CounsellorFollowup::query()->create($payload);

            $this->recordEvent($followup, $actor, 'created', null, 'Follow-up created.');

            return $followup->fresh(['studentSource', 'assignee', 'student']);
        });
    }

    /** @param array<string, mixed> $data */
    public function update(CounsellorFollowup $followup, User $actor, array $data): CounsellorFollowup
    {
        return DB::transaction(function () use ($followup, $actor, $data) {
            $before = $this->snapshot($followup);
            $beforeLastUpdateAt = $followup->last_update_at?->toIso8601String();
            $payload = $this->normalizePayload($data, false);

            if (array_key_exists('last_update_at', $data)) {
                $raw = $data['last_update_at'];
                if ($raw === null || $raw === '') {
                    throw ValidationException::withMessages([
                        'last_update_at' => ['Last update date is required.'],
                    ]);
                }
                try {
                    $parsed = Carbon::parse((string) $raw);
                } catch (\Throwable) {
                    throw ValidationException::withMessages([
                        'last_update_at' => ['Invalid last update date.'],
                    ]);
                }
                if ($parsed->greaterThan(now()->addMinute())) {
                    throw ValidationException::withMessages([
                        'last_update_at' => ['Last update cannot be in the future.'],
                    ]);
                }
                $payload['last_update_at'] = $parsed;
            }

            $this->recomputeEndDateForUpdate($followup, $payload);

            $manualStatusRequested = false;
            if (array_key_exists('status', $payload)) {
                $requested = CounsellorFollowupStatus::normalize((string) $payload['status']);
                if (CounsellorFollowupStatus::isManual($requested)) {
                    $payload['status'] = $requested;
                    $manualStatusRequested = true;
                } else {
                    // Pipeline statuses are checklist-driven; ignore client overrides.
                    unset($payload['status']);
                }
            }

            $this->assertChecklistGating($followup, $payload);

            $scheduleTouched = array_key_exists('start_date', $payload) || array_key_exists('weeks', $payload);
            $lastUpdateTouched = array_key_exists('last_update_at', $payload);

            // Auto-bump activity time on normal edits; keep a counselor's manual timestamp when sent.
            if (! $lastUpdateTouched && $payload !== []) {
                $payload['last_update_at'] = now();
            }

            if ($payload === []) {
                return $followup->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
            }

            $followup->fill($payload);
            $followup->save();

            if (! $manualStatusRequested && ! CounsellorFollowupStatus::isTerminal((string) $followup->status)) {
                $computed = $this->recomputeStatusFromChecklist($followup);
                if ($computed !== CounsellorFollowupStatus::normalize((string) $followup->status)) {
                    $followup->status = $computed;
                    $followup->save();
                }
            }

            $followup->refresh();

            if ($scheduleTouched) {
                $this->amendLinkedBookingScheduleFromFollowup($followup, $actor);
            }

            $this->syncLinkedBookingStatusFromChecklist($followup, $actor);

            $after = $this->snapshot($followup);
            $changes = $this->diff($before, $after);

            if ($lastUpdateTouched) {
                $afterLastUpdateAt = $followup->last_update_at?->toIso8601String();
                if ($beforeLastUpdateAt !== $afterLastUpdateAt) {
                    $changes['last_update_at'] = [
                        'before' => $beforeLastUpdateAt,
                        'after' => $afterLastUpdateAt,
                    ];
                }
            }

            if ($changes !== []) {
                $eventType = isset($changes['status']) ? 'status_changed' : 'updated';
                $this->recordEvent($followup, $actor, $eventType, $changes);
            }

            return $followup->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    public function appendNote(CounsellorFollowup $followup, User $actor, string $message): CounsellorFollowup
    {
        $message = trim($message);
        if ($message === '') {
            throw ValidationException::withMessages(['message' => ['Note cannot be empty.']]);
        }

        return DB::transaction(function () use ($followup, $actor, $message) {
            $existing = trim((string) $followup->notes);
            $followup->notes = $existing === '' ? $message : $existing."\n\n".$message;
            $followup->last_update_at = now();
            $followup->save();

            $this->recordEvent($followup, $actor, 'note_added', null, $message);

            return $followup->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    public function linkStudent(CounsellorFollowup $followup, User $actor, int $studentUserId): CounsellorFollowup
    {
        $student = User::query()->find($studentUserId);
        if (! $student || $student->role !== 'lg_student') {
            throw ValidationException::withMessages(['student_user_id' => ['Student account not found.']]);
        }

        return DB::transaction(function () use ($followup, $actor, $student) {
            $before = $this->snapshot($followup);

            $followup->student_user_id = $student->id;
            if (blank($followup->name)) {
                $followup->name = $student->name;
            }
            if (blank($followup->email)) {
                $followup->email = $student->email;
            }
            if (blank($followup->phone)) {
                $followup->phone = $student->phone;
            }
            $followup->last_update_at = now();
            $followup->save();

            if (! $this->studentService->isMyStudent($actor->id, $student->id) && $actor->hasRole('counsellor')) {
                $this->studentService->assignStudent($student->id, $actor->id, $actor);
            }

            $changes = $this->diff($before, $this->snapshot($followup));
            $this->recordEvent($followup, $actor, 'linked_student', $changes, 'Linked student #'.$student->id);

            return $followup->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    /** @param array<string, mixed> $studentData */
    public function createAndLinkStudent(CounsellorFollowup $followup, User $actor, array $studentData): CounsellorFollowup
    {
        return DB::transaction(function () use ($followup, $actor, $studentData) {
            // Skip auto follow-up: this CRM row is the follow-up being linked.
            $student = $this->studentService->createStudent($actor, $studentData, 'created', false);
            $linked = $this->linkStudent($followup, $actor, $student->id);

            return $this->syncAutoFollowupForStudent($student->fresh(), $actor) ?? $linked;
        });
    }

    /**
     * Create an automated CRM follow-up for a student account when missing.
     * New rows always start at sent_quotes_ask_choose_pay_initial_fg.
     */
    public function syncAutoFollowupForStudent(User $student, ?User $actor = null): ?CounsellorFollowup
    {
        if ($student->role !== 'lg_student' && ! $student->hasRole('lg_student')) {
            return null;
        }

        $student = $student->fresh(['studentSource', 'profile.studentSource']) ?? $student;
        $targetStatus = $this->resolveAutoFollowupStatus($student);
        $assigneeId = app(StaffAssignmentService::class)->resolveAssigneeForStudent($student);

        if (! $assigneeId) {
            return null;
        }

        $actor = $actor ?: User::query()->find($assigneeId);

        $followup = CounsellorFollowup::query()
            ->where('student_user_id', $student->id)
            ->whereNotIn('status', CounsellorFollowupStatus::TERMINAL)
            ->orderByDesc('id')
            ->first();

        if ($followup) {
            $this->maybeAdvanceAutoStatus($followup, $targetStatus, $actor);
            $this->maybeFillFollowupBasicsFromStudent($followup, $student, $actor);

            return $followup->fresh(['studentSource', 'assignee', 'student']);
        }

        if (! $actor) {
            return null;
        }

        return $this->create($actor, [
            'student_user_id' => $student->id,
            'assigned_to' => $assigneeId,
            'student_type' => CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED,
            'status' => $targetStatus,
            'name' => $student->name,
            'phone' => $student->phone,
            'email' => $student->email,
            'student_source_id' => $student->resolveStudentSource()?->id,
            'notes' => 'Auto-created when student account was registered.',
        ]);
    }

    public function resolveAutoFollowupStatus(User $student): string
    {
        return CounsellorFollowupStatus::defaultForNewStudent();
    }

    public function studentHasFollowupBasics(User $student): bool
    {
        $hasName = filled(trim((string) $student->name));
        $hasContact = filled(trim((string) ($student->phone ?? '')))
            || filled(trim((string) ($student->email ?? '')));
        $hasSource = (bool) $student->resolveStudentSource();

        return $hasName && $hasContact && $hasSource;
    }

    public function studentHasBookings(int $studentUserId): bool
    {
        if ($studentUserId <= 0) {
            return false;
        }

        return LanguageCourseBooking::query()->where('user_id', $studentUserId)->exists()
            || OnlineCourseBooking::query()->where('user_id', $studentUserId)->exists();
    }

    private function maybeAdvanceAutoStatus(
        CounsellorFollowup $followup,
        string $targetStatus,
        ?User $actor,
    ): void {
        // Early pipeline auto-advance removed; new students always start at the first status.
        // Keep method for call-site compatibility — no-op unless still on a legacy early status.
        $current = CounsellorFollowupStatus::normalize((string) $followup->status);
        $target = CounsellorFollowupStatus::normalize($targetStatus);

        if ($current !== $target && $actor && $current === CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG) {
            return;
        }
    }

    private function maybeFillFollowupBasicsFromStudent(
        CounsellorFollowup $followup,
        User $student,
        ?User $actor,
    ): void {
        if (! $actor) {
            return;
        }

        $payload = [];
        if (blank($followup->name) && filled($student->name)) {
            $payload['name'] = $student->name;
        }
        if (blank($followup->email) && filled($student->email)) {
            $payload['email'] = $student->email;
        }
        if (blank($followup->phone) && filled($student->phone)) {
            $payload['phone'] = $student->phone;
        }
        if (! $followup->student_source_id && $student->resolveStudentSource()) {
            $payload['student_source_id'] = $student->resolveStudentSource()->id;
        }

        if ($payload !== []) {
            $this->update($followup, $actor, $payload);
        }
    }

    public function extend(CounsellorFollowup $followup, User $actor, ?array $overrides = null): CounsellorFollowup
    {
        return DB::transaction(function () use ($followup, $actor, $overrides) {
            $overrides = $overrides ?? [];

            // Complete the previous booking — do not attach it or copy its course period
            // onto the new extension follow-up (fresh Quotes / empty course until a new quote).
            $linked = $this->resolveLinkedOrLatestConfirmedBooking($followup);
            if ($linked) {
                [$booking, $bookingType] = $linked;
                $this->completeBookingForExtend($booking, $bookingType, $actor);
            }

            $data = [
                'student_user_id' => $followup->student_user_id,
                'assigned_to' => $followup->assigned_to,
                'student_type' => $followup->student_type,
                'leads' => $followup->leads ?: CounsellorFollowupEnums::LEAD_HOT,
                'status' => $overrides['status'] ?? CounsellorFollowupStatus::defaultForNewStudent(),
                'name' => $followup->name,
                'phone' => $followup->phone,
                'email' => $followup->email,
                'student_source_id' => $followup->student_source_id,
                'school_name' => null,
                'start_date' => null,
                'weeks' => null,
                'notes' => $overrides['notes'] ?? null,
                'student_picked_quote' => null,
                'confirmed_price_accommodation' => null,
                'sent_initial_pay_to_team' => null,
                'confirm_initial_pay_to_school' => null,
                'sent_confirmation_visa_to_student' => null,
                'sent_visa_to_school' => null,
                'sent_full_pay_to_team' => null,
                'sent_flight_details_to_school' => null,
                'confirm_full_pay_to_school' => null,
                'sent_final_accommodation_to_student' => null,
                'pickup_followup_2_days_before' => null,
                'student_started' => null,
                'paid_to_student' => null,
                'want_to_extend' => null,
            ];

            $new = $this->create($actor, $data);

            $this->recordEvent(
                $followup,
                $actor,
                'extension_created',
                ['new_followup_id' => ['before' => null, 'after' => $new->id]],
                'Created extension follow-up #'.$new->id
            );

            $this->recordEvent(
                $new,
                $actor,
                'extension_created',
                ['from_followup_id' => ['before' => null, 'after' => $followup->id]],
                'Extended from follow-up #'.$followup->id
            );

            // Mark the previous follow-up Completed (Extend only).
            $before = $this->snapshot($followup);
            $followup->want_to_extend = CounsellorFollowupEnums::TRI_YES;
            $followup->status = CounsellorFollowupStatus::COMPLETED;
            $followup->save();
            $this->recordEvent(
                $followup,
                $actor,
                'status_changed',
                $this->diff($before, $this->snapshot($followup)),
                'Marked completed via extension.'
            );

            return $new->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    /**
     * Attach an open booking as the agreed course for this follow-up.
     * Upgrades pending → confirmed_with_student; demotes previous linked if safe.
     */
    public function attachBookingAsAgreed(
        CounsellorFollowup $followup,
        User $actor,
        string $bookingType,
        int $bookingId,
    ): CounsellorFollowup {
        return DB::transaction(function () use ($followup, $actor, $bookingType, $bookingId) {
            if (! in_array($bookingType, ['language_course', 'online_course'], true)) {
                throw ValidationException::withMessages([
                    'booking_type' => ['Invalid booking type.'],
                ]);
            }

            if (! $followup->student_user_id) {
                throw ValidationException::withMessages([
                    'booking_id' => ['Link a student account before selecting a booking.'],
                ]);
            }

            $booking = $bookingType === 'online_course'
                ? OnlineCourseBooking::query()->find($bookingId)
                : LanguageCourseBooking::query()->find($bookingId);

            if (! $booking || (int) $booking->user_id !== (int) $followup->student_user_id) {
                throw ValidationException::withMessages([
                    'booking_id' => ['Booking not found for this student.'],
                ]);
            }

            $status = (string) $booking->status;
            if (in_array($status, [
                BookingStatus::COMPLETED,
                BookingStatus::REJECTED,
                BookingStatus::CANCELLED,
            ], true)) {
                throw ValidationException::withMessages([
                    'booking_id' => ['This booking cannot be selected.'],
                ]);
            }

            $previous = $this->resolveLinkedBooking($followup);
            if ($previous) {
                [$prevBooking, $prevType] = $previous;
                $same = $prevType === $bookingType && (int) $prevBooking->id === (int) $booking->id;
                if (! $same) {
                    $this->demoteBookingToPendingIfSafe($prevBooking, $prevType, $actor);
                }
            }

            $booking = $booking->fresh();
            $status = (string) $booking->status;
            if (in_array($status, [BookingStatus::PENDING, BookingStatus::CONFIRMED], true)) {
                app(BookingPaymentService::class)->updateStatus(
                    $booking,
                    $bookingType,
                    $actor,
                    BookingStatus::CONFIRMED_WITH_STUDENT,
                    ['note' => 'Confirmed via follow-up course period selection.'],
                    false,
                    true,
                );
                $booking = $booking->fresh();
            }

            // Ensure only this follow-up keeps the link to the selected booking.
            CounsellorFollowup::query()
                ->where('id', '!=', $followup->id)
                ->where('linked_booking_type', $bookingType)
                ->where('linked_booking_id', $booking->id)
                ->update([
                    'linked_booking_type' => null,
                    'linked_booking_id' => null,
                ]);

            $booking->loadMissing(['school', 'course.branch.city', 'course']);
            $schoolLabel = $this->resolveAgreedSchoolCourseLabel($booking);
            $payload = array_filter([
                'school_name' => filled($schoolLabel) ? (string) $schoolLabel : null,
                'start_date' => optional($booking->start_date)->format('Y-m-d'),
                'weeks' => $booking->weeks !== null ? (int) $booking->weeks : null,
            ], fn ($v) => $v !== null && $v !== '');

            if ($payload !== []) {
                $this->update($followup->fresh(), $actor, $payload);
            }

            $fresh = $followup->fresh();
            $fresh->linked_booking_type = $bookingType;
            $fresh->linked_booking_id = $booking->id;
            $fresh->save();

            $this->recordEvent(
                $fresh,
                $actor,
                'course_period_attached',
                null,
                'Attached booking '.($booking->reference_no ?: '#'.$booking->id).' as agreed course.',
            );

            return $fresh->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    /**
     * Manually set agreed course period and unlink any attached booking.
     *
     * @param  array{school?: string|null, city?: string|null, course?: string|null, start_date?: string|null, weeks?: int|null}  $parts
     */
    public function setManualCoursePeriod(
        CounsellorFollowup $followup,
        User $actor,
        array $parts,
    ): CounsellorFollowup {
        return DB::transaction(function () use ($followup, $actor, $parts) {
            $previous = $this->resolveLinkedBooking($followup);
            if ($previous) {
                [$prevBooking, $prevType] = $previous;
                $this->demoteBookingToPendingIfSafe($prevBooking, $prevType, $actor);
            }

            $labelParts = array_values(array_filter([
                filled($parts['school'] ?? null) ? trim((string) $parts['school']) : null,
                filled($parts['city'] ?? null) ? trim((string) $parts['city']) : null,
                filled($parts['course'] ?? null) ? trim((string) $parts['course']) : null,
            ]));

            if ($labelParts === [] && empty($parts['start_date']) && ($parts['weeks'] ?? null) === null) {
                throw ValidationException::withMessages([
                    'school' => ['Enter school details or dates.'],
                ]);
            }

            $payload = [
                'school_name' => $labelParts === [] ? null : implode(' - ', $labelParts),
                'start_date' => $parts['start_date'] ?? null,
                'weeks' => array_key_exists('weeks', $parts) ? $parts['weeks'] : null,
            ];

            $updated = $this->update($followup->fresh(), $actor, $payload);
            $updated->linked_booking_type = 'manual';
            $updated->linked_booking_id = null;
            $updated->save();

            $this->recordEvent(
                $updated,
                $actor,
                'course_period_manual',
                null,
                'Set agreed course period manually.',
            );

            return $updated->fresh(['studentSource', 'assignee', 'student', 'events.actor']);
        });
    }

    /**
     * Demote confirmed-with-student (or legacy confirmed) bookings back to pending.
     * Does not regress later pipeline statuses (school confirmed / paid / etc.).
     */
    public function demoteBookingToPendingIfSafe(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        User $actor,
    ): void {
        $current = (string) $booking->status;
        if (! in_array($current, [BookingStatus::CONFIRMED_WITH_STUDENT, BookingStatus::CONFIRMED], true)) {
            return;
        }

        try {
            app(BookingPaymentService::class)->updateStatus(
                $booking,
                $type,
                $actor,
                BookingStatus::PENDING,
                ['note' => 'Unlinked from follow-up course period.'],
                false,
                true,
            );
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /**
     * When a booking is confirmed with the student, push school/dates and
     * Pioneers discount/free-services total onto active CRM follow-ups.
     *
     * @return int Number of follow-ups updated
     */
    public function syncCoursePeriodFromConfirmedBooking(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        User $actor,
    ): int {
        $studentId = (int) ($booking->user_id ?? 0);
        if ($studentId <= 0) {
            return 0;
        }

        $booking->loadMissing([
            'school',
            'course.branch.city',
            'course',
        ]);

        $schoolLabel = $this->resolveAgreedSchoolCourseLabel($booking);
        $startDate = optional($booking->start_date)->format('Y-m-d');
        $weeks = $booking->weeks !== null ? (int) $booking->weeks : null;

        $payload = [];
        if (filled($schoolLabel)) {
            $payload['school_name'] = (string) $schoolLabel;
        }
        if ($startDate) {
            $payload['start_date'] = $startDate;
        }
        if ($weeks !== null) {
            $payload['weeks'] = $weeks;
        }

        if ($payload === []) {
            return 0;
        }

        $baseQuery = CounsellorFollowup::query()
            ->where('student_user_id', $studentId)
            ->whereNotIn('status', CounsellorFollowupStatus::TERMINAL);

        $assigneeId = (int) ($booking->assigned_to ?: $actor->id);
        $followups = (clone $baseQuery)
            ->when($assigneeId > 0, fn ($q) => $q->where('assigned_to', $assigneeId))
            ->orderByDesc('id')
            ->get();

        if ($followups->isEmpty()) {
            $followups = $baseQuery->orderByDesc('id')->get();
        }

        $bookingType = $booking instanceof LanguageCourseBooking ? 'language_course' : 'online_course';

        $updated = 0;
        foreach ($followups as $followup) {
            // Only the first active follow-up receives the course period + booking link.
            // Other open follow-ups must stay unselected until the counselor picks one.
            $this->update($followup, $actor, $payload);

            $fresh = $followup->fresh();
            $fresh->linked_booking_type = $bookingType;
            $fresh->linked_booking_id = $booking->id;
            $fresh->save();

            $this->recordEvent(
                $fresh,
                $actor,
                'synced_from_booking',
                null,
                'Synced course period from booking '.($booking->reference_no ?: '#'.$booking->id),
            );
            $updated++;
            break;
        }

        return $updated;
    }

    /**
     * Pioneers cash benefits (SIM, etc.) + free-service waivers (e-visa, materials…).
     * Excludes school course/accommodation discounts.
     */
    public function resolvePioneersDiscountTotalForFollowup(
        LanguageCourseBooking|OnlineCourseBooking $booking,
    ): ?float {
        if (! $booking instanceof LanguageCourseBooking) {
            return null;
        }

        $pricing = is_array($booking->pricing_snapshot) ? $booking->pricing_snapshot : [];

        $cash = (float) ($pricing['pioneersCashTotal'] ?? $booking->pioneers_discount_total ?? 0);
        $waiver = (float) ($pricing['pioneersWaiverTotal'] ?? 0);

        if ($cash <= 0 && ! empty($pricing['pioneersCashLines']) && is_array($pricing['pioneersCashLines'])) {
            $cash = (float) array_sum(array_map(
                fn ($line) => (float) ($line['total'] ?? 0),
                $pricing['pioneersCashLines'],
            ));
        }

        if ($waiver <= 0 && ! empty($pricing['pioneersWaiverLines']) && is_array($pricing['pioneersWaiverLines'])) {
            $waiver = (float) array_sum(array_map(
                fn ($line) => (float) ($line['total'] ?? 0),
                $pricing['pioneersWaiverLines'],
            ));
        }

        return round(max(0, $cash + $waiver), 2);
    }

    /**
     * Build "school - city - course" for the follow-up agreed course field.
     */
    public function resolveAgreedSchoolCourseLabel(
        LanguageCourseBooking|OnlineCourseBooking $booking,
    ): ?string {
        $school = $booking->school?->name_en
            ?? $booking->school?->name
            ?? null;

        $city = null;
        $course = null;

        if ($booking instanceof LanguageCourseBooking) {
            $booking->loadMissing('course.branch.city');
            $city = $booking->course?->branch?->city?->name_en
                ?? $booking->course?->branch?->city?->name
                ?? null;
            $course = $booking->course?->course_name_from_school
                ?? $booking->course?->name
                ?? null;
        } else {
            $booking->loadMissing('course');
            $course = $booking->course?->name
                ?? $booking->course?->ar_name
                ?? null;
        }

        $parts = array_values(array_filter([
            filled($school) ? trim((string) $school) : null,
            filled($city) ? trim((string) $city) : null,
            filled($course) ? trim((string) $course) : null,
        ]));

        return $parts === [] ? null : implode(' - ', $parts);
    }

    /** @return array{bookings: list<array<string, mixed>>, quotations: list<array<string, mixed>>} */
    public function relatedBookingsAndQuotations(CounsellorFollowup $followup, ?int $counsellorId = null): array
    {
        if (! $followup->student_user_id) {
            return ['bookings' => [], 'quotations' => []];
        }

        $studentId = (int) $followup->student_user_id;

        $languageLinkedId = $followup->linked_booking_type === 'language_course'
            ? (int) ($followup->linked_booking_id ?: 0)
            : 0;
        $onlineLinkedId = $followup->linked_booking_type === 'online_course'
            ? (int) ($followup->linked_booking_id ?: 0)
            : 0;

        $language = LanguageCourseBooking::query()
            ->where('user_id', $studentId)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            // Completed bookings belong to a finished period — only show if linked to this follow-up.
            ->where(function ($q) use ($languageLinkedId) {
                $q->where('status', '!=', BookingStatus::COMPLETED);
                if ($languageLinkedId > 0) {
                    $q->orWhere('id', $languageLinkedId);
                }
            })
            ->with(['school', 'course.branch.city'])
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(function ($b) use ($counsellorId, $followup) {
                $city = $b->course?->branch?->city?->name_en
                    ?? $b->course?->branch?->city?->name
                    ?? null;
                $course = $b->course?->course_name_from_school
                    ?? $b->course?->name
                    ?? null;
                $school = $b->school?->name_en ?? $b->school?->name;

                return [
                    'id' => $b->id,
                    'type' => 'language_course',
                    'reference_no' => $b->reference_no,
                    'status' => $b->status,
                    'status_label' => BookingStatus::label($b->status),
                    'total_amount' => (float) $b->total_amount,
                    'display_currency' => $b->display_currency,
                    'school_name' => $school,
                    'city_name' => $city,
                    'course_name' => $course,
                    'title' => $this->resolveAgreedSchoolCourseLabel($b),
                    'start_date' => optional($b->start_date)->format('Y-m-d'),
                    'end_date' => $this->computeEndDate(optional($b->start_date)->format('Y-m-d'), $b->weeks),
                    'weeks' => $b->weeks,
                    'assigned_to' => $b->assigned_to,
                    'can_manage' => $counsellorId ? (int) $b->assigned_to === $counsellorId : true,
                    'is_linked' => $followup->linked_booking_type === 'language_course'
                        && (int) $followup->linked_booking_id === (int) $b->id,
                    'created_at' => $b->created_at?->toIso8601String(),
                ];
            });

        $online = OnlineCourseBooking::query()
            ->where('user_id', $studentId)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            ->where(function ($q) use ($onlineLinkedId) {
                $q->where('status', '!=', BookingStatus::COMPLETED);
                if ($onlineLinkedId > 0) {
                    $q->orWhere('id', $onlineLinkedId);
                }
            })
            ->with(['school', 'course'])
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(function ($b) use ($counsellorId, $followup) {
                $school = $b->school?->name_en ?? $b->school?->name;
                $course = $b->course?->name ?? $b->course?->ar_name ?? null;

                return [
                    'id' => $b->id,
                    'type' => 'online_course',
                    'reference_no' => $b->reference_no,
                    'status' => $b->status,
                    'status_label' => BookingStatus::label($b->status),
                    'total_amount' => (float) $b->total_amount,
                    'display_currency' => $b->display_currency,
                    'school_name' => $school,
                    'city_name' => null,
                    'course_name' => $course,
                    'title' => $this->resolveAgreedSchoolCourseLabel($b),
                    'start_date' => optional($b->start_date)->format('Y-m-d'),
                    'end_date' => $this->computeEndDate(optional($b->start_date)->format('Y-m-d'), $b->weeks),
                    'weeks' => $b->weeks,
                    'assigned_to' => $b->assigned_to,
                    'can_manage' => $counsellorId ? (int) $b->assigned_to === $counsellorId : true,
                    'is_linked' => $followup->linked_booking_type === 'online_course'
                        && (int) $followup->linked_booking_id === (int) $b->id,
                    'created_at' => $b->created_at?->toIso8601String(),
                ];
            });

        $quotations = Quotation::query()
            ->where('student_user_id', $studentId)
            ->when($counsellorId, fn ($q) => $q->where('assigned_to', $counsellorId))
            ->with('school')
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (Quotation $q) => [
                'id' => $q->id,
                'reference_no' => $q->reference_no,
                'status' => $q->status,
                'booking_type' => $q->booking_type,
                'school_name' => $q->school?->name_en ?? $q->school?->name,
                'total_amount' => (float) $q->total_amount,
                'display_currency' => $q->display_currency,
                'created_at' => $q->created_at?->toIso8601String(),
            ]);

        return [
            'bookings' => $language->concat($online)
                ->sort(function (array $a, array $b) {
                    $aLinked = ! empty($a['is_linked']);
                    $bLinked = ! empty($b['is_linked']);
                    if ($aLinked !== $bLinked) {
                        return $aLinked ? -1 : 1;
                    }

                    return strcmp((string) ($b['created_at'] ?? ''), (string) ($a['created_at'] ?? ''));
                })
                ->values()
                ->all(),
            'quotations' => $quotations->values()->all(),
        ];
    }

    /**
     * @param  Collection<int, CounsellorFollowup>|iterable<CounsellorFollowup>  $followups
     * @return Collection<int, array<string, mixed>>
     */
    public function mapListCollection(iterable $followups, string $locale = 'en'): Collection
    {
        $items = Collection::wrap($followups)->values();
        $studentIds = $items->pluck('student_user_id')->filter()->map(fn ($id) => (int) $id)->unique()->values();
        $nearestStarts = $this->nearestOpenBookingStartDatesByStudent($studentIds);

        return $items->map(fn (CounsellorFollowup $followup) => $this->mapListPayload(
            $followup,
            $locale,
            $nearestStarts[(int) $followup->student_user_id] ?? null,
        ));
    }

    /** @return array<string, mixed> */
    public function mapListPayload(
        CounsellorFollowup $followup,
        string $locale = 'en',
        ?string $nearestOpenBookingStart = null,
    ): array {
        $periodConfirmed = filled($followup->start_date);
        $periodStart = $periodConfirmed
            ? optional($followup->start_date)->format('Y-m-d')
            : $nearestOpenBookingStart;
        $periodEnd = $periodConfirmed
            ? optional($followup->end_date)->format('Y-m-d')
            : null;

        return [
            'id' => $followup->id,
            'student_user_id' => $followup->student_user_id,
            'assigned_to' => $followup->assigned_to,
            'assignee_name' => $followup->assignee?->name,
            'student_type' => $followup->student_type,
            'student_type_label' => CounsellorFollowupEnums::studentTypeLabel((string) $followup->student_type),
            'leads' => $followup->leads ?: CounsellorFollowupEnums::LEAD_HOT,
            'leads_label' => CounsellorFollowupEnums::leadsLabel($followup->leads),
            'status' => CounsellorFollowupStatus::normalize((string) $followup->status),
            'status_label' => CounsellorFollowupStatus::label((string) $followup->status, $followup->student_type),
            'name' => $followup->name,
            'phone' => $followup->phone,
            'email' => $followup->email,
            'school_name' => $followup->school_name,
            'start_date' => optional($followup->start_date)->format('Y-m-d'),
            'weeks' => $followup->weeks,
            'end_date' => optional($followup->end_date)->format('Y-m-d'),
            'period_confirmed' => $periodConfirmed,
            'period_start_date' => $periodStart,
            'period_end_date' => $periodEnd,
            'student_source' => $followup->studentSource ? [
                'id' => $followup->studentSource->id,
                'code' => $followup->studentSource->code,
                'name' => $followup->studentSource->displayName($locale),
                'category' => $followup->studentSource->category,
            ] : null,
            'student_picked_quote' => $followup->student_picked_quote,
            'student_picked_quote_label' => CounsellorFollowupEnums::triStateLabel($followup->student_picked_quote),
            'confirmed_price_accommodation' => $followup->confirmed_price_accommodation,
            'confirmed_price_accommodation_label' => CounsellorFollowupEnums::triStateLabel($followup->confirmed_price_accommodation),
            'sent_initial_pay_to_team' => $followup->sent_initial_pay_to_team,
            'sent_initial_pay_to_team_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_initial_pay_to_team),
            'confirm_initial_pay_to_school' => $followup->confirm_initial_pay_to_school,
            'confirm_initial_pay_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->confirm_initial_pay_to_school),
            'sent_confirmation_visa_to_student' => $followup->sent_confirmation_visa_to_student,
            'sent_confirmation_visa_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_confirmation_visa_to_student),
            'sent_visa_to_school' => $followup->sent_visa_to_school,
            'sent_visa_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_visa_to_school),
            'sent_full_pay_to_team' => $followup->sent_full_pay_to_team,
            'sent_full_pay_to_team_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_full_pay_to_team),
            'sent_flight_details_to_school' => $followup->sent_flight_details_to_school,
            'sent_flight_details_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_flight_details_to_school),
            'confirm_full_pay_to_school' => $followup->confirm_full_pay_to_school,
            'confirm_full_pay_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->confirm_full_pay_to_school),
            'sent_final_accommodation_to_student' => $followup->sent_final_accommodation_to_student,
            'sent_final_accommodation_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_final_accommodation_to_student),
            'pickup_followup_2_days_before' => $followup->pickup_followup_2_days_before,
            'pickup_followup_2_days_before_label' => CounsellorFollowupEnums::triStateLabel($followup->pickup_followup_2_days_before),
            'student_started' => $followup->student_started,
            'student_started_label' => CounsellorFollowupEnums::triStateLabel($followup->student_started),
            'paid_to_student' => $followup->paid_to_student,
            'paid_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->paid_to_student),
            'want_to_extend' => $followup->want_to_extend,
            'want_to_extend_label' => CounsellorFollowupEnums::triStateLabel($followup->want_to_extend),
            'last_update_at' => ($followup->last_update_at ?? $followup->updated_at)?->toIso8601String(),
            'updated_at' => $followup->updated_at?->toIso8601String(),
            'created_at' => $followup->created_at?->toIso8601String(),
        ];
    }

    /**
     * Nearest booking start date per student among open (not cancelled/rejected) bookings.
     * Used before a confirmed course period is written onto the follow-up.
     *
     * @param  Collection<int, int>  $studentIds
     * @return array<int, string> student_user_id => Y-m-d
     */
    public function nearestOpenBookingStartDatesByStudent(Collection $studentIds): array
    {
        $ids = $studentIds->filter()->unique()->values();
        if ($ids->isEmpty()) {
            return [];
        }

        $excluded = [BookingStatus::CANCELLED, BookingStatus::REJECTED];
        $today = Carbon::today('Asia/Riyadh');

        $language = LanguageCourseBooking::query()
            ->whereIn('user_id', $ids)
            ->whereNotNull('start_date')
            ->whereNotIn('status', $excluded)
            ->get(['user_id', 'start_date']);

        $online = OnlineCourseBooking::query()
            ->whereIn('user_id', $ids)
            ->whereNotNull('start_date')
            ->whereNotIn('status', $excluded)
            ->get(['user_id', 'start_date']);

        $byStudent = [];
        foreach ($language->concat($online) as $booking) {
            $uid = (int) $booking->user_id;
            $start = $booking->start_date instanceof Carbon
                ? $booking->start_date->copy()->startOfDay()
                : Carbon::parse($booking->start_date)->startOfDay();
            $byStudent[$uid][] = $start;
        }

        $out = [];
        foreach ($byStudent as $uid => $dates) {
            $upcoming = collect($dates)->filter(fn (Carbon $d) => $d->gte($today))->sortBy(fn (Carbon $d) => $d->timestamp);
            if ($upcoming->isNotEmpty()) {
                $out[$uid] = $upcoming->first()->format('Y-m-d');
                continue;
            }

            $past = collect($dates)->sortByDesc(fn (Carbon $d) => $d->timestamp);
            $out[$uid] = $past->first()->format('Y-m-d');
        }

        return $out;
    }

    /** @return array<string, mixed> */
    public function mapDetailPayload(CounsellorFollowup $followup, string $locale = 'en', ?int $counsellorId = null): array
    {
        $nearest = null;
        if (! $followup->start_date && $followup->student_user_id) {
            $map = $this->nearestOpenBookingStartDatesByStudent(collect([(int) $followup->student_user_id]));
            $nearest = $map[(int) $followup->student_user_id] ?? null;
        }

        $list = $this->mapListPayload($followup, $locale, $nearest);
        $related = $this->relatedBookingsAndQuotations($followup, $counsellorId);

        $events = $followup->relationLoaded('events')
            ? $followup->events
            : $followup->events()->with('actor')->latest('created_at')->limit(100)->get();

        return array_merge($list, [
            'notes' => $followup->notes,
            'discount_pay_note' => $followup->discount_pay_note,
            'linked_booking_type' => $followup->linked_booking_type,
            'linked_booking_id' => $followup->linked_booking_id,
            'student_picked_quote' => $followup->student_picked_quote,
            'student_picked_quote_label' => CounsellorFollowupEnums::triStateLabel($followup->student_picked_quote),
            'confirmed_price_accommodation' => $followup->confirmed_price_accommodation,
            'confirmed_price_accommodation_label' => CounsellorFollowupEnums::triStateLabel($followup->confirmed_price_accommodation),
            'sent_initial_pay_to_team' => $followup->sent_initial_pay_to_team,
            'sent_initial_pay_to_team_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_initial_pay_to_team),
            'confirm_initial_pay_to_school' => $followup->confirm_initial_pay_to_school,
            'confirm_initial_pay_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->confirm_initial_pay_to_school),
            'sent_confirmation_visa_to_student' => $followup->sent_confirmation_visa_to_student,
            'sent_confirmation_visa_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_confirmation_visa_to_student),
            'sent_visa_to_school' => $followup->sent_visa_to_school,
            'sent_visa_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_visa_to_school),
            'sent_full_pay_to_team' => $followup->sent_full_pay_to_team,
            'sent_full_pay_to_team_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_full_pay_to_team),
            'sent_flight_details_to_school' => $followup->sent_flight_details_to_school,
            'sent_flight_details_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_flight_details_to_school),
            'confirm_full_pay_to_school' => $followup->confirm_full_pay_to_school,
            'confirm_full_pay_to_school_label' => CounsellorFollowupEnums::triStateLabel($followup->confirm_full_pay_to_school),
            'sent_final_accommodation_to_student' => $followup->sent_final_accommodation_to_student,
            'sent_final_accommodation_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->sent_final_accommodation_to_student),
            'pickup_followup_2_days_before' => $followup->pickup_followup_2_days_before,
            'pickup_followup_2_days_before_label' => CounsellorFollowupEnums::triStateLabel($followup->pickup_followup_2_days_before),
            'student_started' => $followup->student_started,
            'student_started_label' => CounsellorFollowupEnums::triStateLabel($followup->student_started),
            'paid_to_student' => $followup->paid_to_student,
            'paid_to_student_label' => CounsellorFollowupEnums::triStateLabel($followup->paid_to_student),
            'want_to_extend' => $followup->want_to_extend,
            'want_to_extend_label' => CounsellorFollowupEnums::triStateLabel($followup->want_to_extend),
            'created_by' => $followup->created_by,
            'bookings' => $related['bookings'],
            'quotations' => $related['quotations'],
            'events' => $events->sortByDesc('created_at')->values()->map(fn (CounsellorFollowupEvent $e) => [
                'id' => $e->id,
                'event_type' => $e->event_type,
                'message' => $e->message,
                'changes' => $e->changes,
                'actor_name' => $e->actor?->name,
                'actor_user_id' => $e->actor_user_id,
                'created_at' => $e->created_at?->toIso8601String(),
            ])->all(),
            'meta' => [
                'statuses' => collect(CounsellorFollowupStatus::labels($followup->student_type))->map(fn ($label, $value) => [
                    'value' => $value,
                    'label' => $label,
                ])->values()->all(),
                'manual_statuses' => collect(CounsellorFollowupStatus::MANUAL)->map(fn ($value) => [
                    'value' => $value,
                    'label' => CounsellorFollowupStatus::label($value, $followup->student_type),
                ])->values()->all(),
                'student_types' => collect(CounsellorFollowupEnums::studentTypeLabels())->map(fn ($label, $value) => [
                    'value' => $value,
                    'label' => $label,
                ])->values()->all(),
                'leads_options' => collect(CounsellorFollowupEnums::leadsLabels())->map(fn ($label, $value) => [
                    'value' => $value,
                    'label' => $label,
                ])->values()->all(),
                'tri_states' => collect(CounsellorFollowupEnums::triStateLabels())->map(fn ($label, $value) => [
                    'value' => $value,
                    'label' => $label,
                ])->values()->all(),
                'checklist' => CounsellorFollowupEnums::checklistMeta($followup->student_type),
            ],
        ]);
    }

    /** @param array<string, mixed> $data */
    public function normalizePayload(array $data, bool $forCreate): array
    {
        $payload = [];

        foreach (self::TRACKED_FIELDS as $field) {
            if (! array_key_exists($field, $data)) {
                continue;
            }
            $payload[$field] = $data[$field];
        }

        if ($forCreate && ! isset($payload['name'])) {
            throw ValidationException::withMessages(['name' => ['Name is required.']]);
        }

        if (isset($payload['student_type']) && ! in_array($payload['student_type'], CounsellorFollowupEnums::STUDENT_TYPES, true)) {
            throw ValidationException::withMessages(['student_type' => ['Invalid student type.']]);
        }

        if (isset($payload['leads']) && ! in_array($payload['leads'], CounsellorFollowupEnums::LEADS, true)) {
            throw ValidationException::withMessages(['leads' => ['Invalid leads value.']]);
        }

        if (isset($payload['status'])) {
            $payload['status'] = CounsellorFollowupStatus::normalize((string) $payload['status']);
            if (! CounsellorFollowupStatus::isValid((string) $payload['status'])) {
                throw ValidationException::withMessages(['status' => ['Invalid status.']]);
            }
        }

        $allowedByField = CounsellorFollowupEnums::checklistAllowedValues();
        foreach (CounsellorFollowupEnums::CHECKLIST_FIELDS as $field) {
            if (! array_key_exists($field, $payload)) {
                continue;
            }
            $payload[$field] = CounsellorFollowupEnums::coerceChecklistValue($field, $payload[$field]);
            if ($payload[$field] === null) {
                continue;
            }
            $allowed = $allowedByField[$field] ?? [];
            if (! in_array($payload[$field], $allowed, true)) {
                throw ValidationException::withMessages([$field => ['Invalid value.']]);
            }
        }

        if (array_key_exists('weeks', $payload)) {
            $payload['weeks'] = $payload['weeks'] === null || $payload['weeks'] === ''
                ? null
                : max(0, (int) $payload['weeks']);
        }

        if (array_key_exists('start_date', $payload)) {
            $payload['start_date'] = $payload['start_date'] ?: null;
        }

        if (array_key_exists('student_source_id', $payload)) {
            $payload['student_source_id'] = $payload['student_source_id'] ? (int) $payload['student_source_id'] : null;
        }

        if (array_key_exists('student_user_id', $payload)) {
            $payload['student_user_id'] = $payload['student_user_id'] ? (int) $payload['student_user_id'] : null;
        }

        if (array_key_exists('assigned_to', $payload)) {
            $payload['assigned_to'] = $payload['assigned_to'] ? (int) $payload['assigned_to'] : null;
        }

        $start = $payload['start_date'] ?? null;
        $weeks = array_key_exists('weeks', $payload) ? $payload['weeks'] : null;

        if (array_key_exists('start_date', $payload) || array_key_exists('weeks', $payload)) {
            $payload['end_date'] = $this->computeEndDate(
                $start,
                $weeks,
            );
        }

        if ($forCreate) {
            // Always start at the first pipeline status (ignore client override).
            $payload['status'] = CounsellorFollowupStatus::defaultForNewStudent();
        }

        if ($forCreate && ! isset($payload['student_type'])) {
            $payload['student_type'] = CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED;
        }

        if ($forCreate && ! isset($payload['leads'])) {
            $payload['leads'] = CounsellorFollowupEnums::LEAD_HOT;
        }

        return $payload;
    }

    /**
     * Ensure checklist fields are filled in order: field N requires fields 0..N-1 done.
     * Order depends on student type (sponsored Final FG is after pickup follow-up).
     *
     * @param  array<string, mixed>  $payload
     */
    public function assertChecklistGating(CounsellorFollowup $followup, array $payload): void
    {
        $studentType = $payload['student_type'] ?? $followup->student_type;
        $fields = CounsellorFollowupEnums::checklistFieldsForStudentType(
            is_string($studentType) ? $studentType : null
        );

        $merged = [];
        foreach ($fields as $field) {
            $merged[$field] = array_key_exists($field, $payload)
                ? $payload[$field]
                : $followup->{$field};
        }

        foreach ($fields as $index => $field) {
            if (! array_key_exists($field, $payload)) {
                continue;
            }
            $newValue = $payload[$field];
            if ($newValue === null || $newValue === '') {
                continue;
            }

            if (in_array($field, [
                'student_picked_quote',
                'confirmed_price_accommodation',
                'sent_initial_pay_to_team',
            ], true) && ! $this->hasCoursePeriodSelection($followup, $payload)) {
                throw ValidationException::withMessages([
                    $field => ['Select a booking (school agreed) before answering this step.'],
                ]);
            }

            for ($i = 0; $i < $index; $i++) {
                $prev = $fields[$i];
                if (! CounsellorFollowupEnums::isChecklistStepDone($prev, $merged[$prev] ?? null)) {
                    throw ValidationException::withMessages([
                        $field => [
                            'Complete "'.CounsellorFollowupEnums::checklistFieldLabel($prev, is_string($studentType) ? $studentType : null).'" first.',
                        ],
                    ]);
                }
            }
        }
    }

    /** Booking attached or manual course period saved via the school-agreed editor. */
    public function hasCoursePeriodSelection(CounsellorFollowup $followup, array $payload = []): bool
    {
        $linkedId = array_key_exists('linked_booking_id', $payload)
            ? $payload['linked_booking_id']
            : $followup->linked_booking_id;
        if (! empty($linkedId)) {
            return true;
        }

        $linkedType = array_key_exists('linked_booking_type', $payload)
            ? $payload['linked_booking_type']
            : $followup->linked_booking_type;

        return $linkedType === 'manual';
    }

    /** Derive pipeline status from checklist values (never returns Completed / Finished / Lost). */
    public function recomputeStatusFromChecklist(CounsellorFollowup $followup): string
    {
        $sponsored = $followup->student_type === CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED;
        $status = CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG;

        if ($followup->student_picked_quote === CounsellorFollowupEnums::TRI_YES) {
            $status = CounsellorFollowupStatus::CONFIRM_BOOKING_PRICE_ACCOMMODATION;
        }

        if ($followup->confirmed_price_accommodation === CounsellorFollowupEnums::TRI_YES) {
            $status = CounsellorFollowupStatus::ASK_INITIAL_OR_FULL_PAY;
        }

        // Ask Initial/Full Pay = yes → Confirm Initial Pay/FG paid to school?
        if ($followup->sent_initial_pay_to_team === CounsellorFollowupEnums::TRI_YES) {
            $status = CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL;
        }

        // Confirm initial pay/FG to school = yes → Ask team for confirmation / visa letter
        if ($followup->confirm_initial_pay_to_school === CounsellorFollowupEnums::TRI_YES) {
            $status = CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA;
        }

        // Sent confirmation/visa to student done → Ask Got Visa?
        if (CounsellorFollowupEnums::isChecklistStepDone(
            'sent_confirmation_visa_to_student',
            $followup->sent_confirmation_visa_to_student
        )) {
            $status = CounsellorFollowupStatus::ASK_GOT_VISA;
        }

        if ($sponsored) {
            // Sponsored: visa → pickup → Final FG → flight → confirm FG → accommodation → started
            if ($followup->sent_visa_to_school === CounsellorFollowupEnums::TRI_YES) {
                $status = CounsellorFollowupStatus::ARRANGE_PICKUP;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'pickup_followup_2_days_before',
                $followup->pickup_followup_2_days_before
            )) {
                $status = CounsellorFollowupStatus::ASK_FULL_PAY_OR_FINAL_FG;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_full_pay_to_team',
                $followup->sent_full_pay_to_team
            )) {
                $status = CounsellorFollowupStatus::ASK_STUDENT_FLIGHT_DETAILS;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_flight_details_to_school',
                $followup->sent_flight_details_to_school
            )) {
                $status = CounsellorFollowupStatus::CONFIRM_FULL_PAY_TO_SCHOOL;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'confirm_full_pay_to_school',
                $followup->confirm_full_pay_to_school
            )) {
                $status = CounsellorFollowupStatus::REQUEST_FINAL_ACCOMMODATION;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_final_accommodation_to_student',
                $followup->sent_final_accommodation_to_student
            )) {
                $status = CounsellorFollowupStatus::ASK_STUDENT_STARTED;
            }
        } else {
            // Self-funded: visa → Full Pay → flight → confirm pay → accommodation → pickup → started
            if ($followup->sent_visa_to_school === CounsellorFollowupEnums::TRI_YES) {
                $status = CounsellorFollowupStatus::ASK_FULL_PAY_OR_FINAL_FG;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_full_pay_to_team',
                $followup->sent_full_pay_to_team
            )) {
                $status = CounsellorFollowupStatus::ASK_STUDENT_FLIGHT_DETAILS;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_flight_details_to_school',
                $followup->sent_flight_details_to_school
            )) {
                $status = CounsellorFollowupStatus::CONFIRM_FULL_PAY_TO_SCHOOL;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'confirm_full_pay_to_school',
                $followup->confirm_full_pay_to_school
            )) {
                $status = CounsellorFollowupStatus::REQUEST_FINAL_ACCOMMODATION;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'sent_final_accommodation_to_student',
                $followup->sent_final_accommodation_to_student
            )) {
                $status = CounsellorFollowupStatus::ARRANGE_PICKUP;
            }

            if (CounsellorFollowupEnums::isChecklistStepDone(
                'pickup_followup_2_days_before',
                $followup->pickup_followup_2_days_before
            )) {
                $status = CounsellorFollowupStatus::ASK_STUDENT_STARTED;
            }
        }

        // Student started = yes → Pay to student
        if ($followup->student_started === CounsellorFollowupEnums::TRI_YES) {
            $status = CounsellorFollowupStatus::PAY_TO_STUDENT;
        }

        // Paid to student done → Ask want to extend?
        if (CounsellorFollowupEnums::isChecklistStepDone(
            'paid_to_student',
            $followup->paid_to_student
        )) {
            $status = CounsellorFollowupStatus::ASK_WANT_TO_EXTEND;
        }

        return $status;
    }

    /**
     * Derive the highest booking status implied by the ops checklist (mapping A).
     */
    public function targetBookingStatusFromChecklist(CounsellorFollowup $followup): ?string
    {
        if ($followup->student_started === CounsellorFollowupEnums::TRI_YES) {
            return BookingStatus::COMPLETED;
        }

        if (CounsellorFollowupEnums::isChecklistStepDone(
            'confirm_full_pay_to_school',
            $followup->confirm_full_pay_to_school
        )) {
            return BookingStatus::PAID;
        }

        if ($followup->sent_initial_pay_to_team === CounsellorFollowupEnums::TRI_YES) {
            return BookingStatus::CONFIRMED_WITH_SCHOOL;
        }

        return null;
    }

    public function syncLinkedBookingStatusFromChecklist(CounsellorFollowup $followup, User $actor): void
    {
        $target = $this->targetBookingStatusFromChecklist($followup);
        if ($target === null) {
            return;
        }

        $resolved = $this->resolveLinkedBooking($followup);
        if (! $resolved) {
            return;
        }

        [$booking, $type] = $resolved;
        $current = (string) $booking->status;

        if (BookingStatus::isHiddenFromPortals($current)) {
            return;
        }

        if (! BookingStatus::isForwardAdvance($current, $target) && $current !== $target) {
            return;
        }

        if ($current === $target) {
            return;
        }

        try {
            app(BookingPaymentService::class)->updateStatus(
                $booking,
                $type,
                $actor,
                $target,
                ['note' => 'Auto-updated from follow-up checklist.'],
                false,
                true,
            );
        } catch (\Throwable $e) {
            report($e);
        }
    }

    public function amendLinkedBookingScheduleFromFollowup(CounsellorFollowup $followup, User $actor): void
    {
        $resolved = $this->resolveLinkedBooking($followup);
        if (! $resolved) {
            return;
        }

        [$booking, $type] = $resolved;
        if (BookingStatus::isHiddenFromPortals((string) $booking->status)) {
            return;
        }

        $start = optional($followup->start_date)->format('Y-m-d');
        $weeks = $followup->weeks !== null ? (int) $followup->weeks : null;
        if (! $start || $weeks === null) {
            return;
        }

        $bookingStart = optional($booking->start_date)->format('Y-m-d');
        $bookingWeeks = $booking->weeks !== null ? (int) $booking->weeks : null;
        if ($bookingStart === $start && $bookingWeeks === $weeks) {
            return;
        }

        try {
            if ($type === 'language_course' && $booking instanceof LanguageCourseBooking) {
                app(\App\Services\LanguageCourse\LanguageCourseBookingService::class)
                    ->amendSchedule($booking, $start, $weeks);
            } else {
                $booking->start_date = $start;
                $booking->weeks = $weeks;
                $booking->save();
            }
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /**
     * @return array{0: LanguageCourseBooking|OnlineCourseBooking, 1: string}|null
     */
    public function resolveLinkedBooking(CounsellorFollowup $followup): ?array
    {
        $type = $followup->linked_booking_type;
        $id = (int) ($followup->linked_booking_id ?? 0);
        if (! in_array($type, ['language_course', 'online_course'], true) || $id <= 0) {
            return null;
        }

        $booking = $type === 'online_course'
            ? OnlineCourseBooking::query()->find($id)
            : LanguageCourseBooking::query()->find($id);

        if (! $booking) {
            return null;
        }

        return [$booking, $type];
    }

    /**
     * Linked booking if set, else latest confirmed-with-student for the student.
     *
     * @return array{0: LanguageCourseBooking|OnlineCourseBooking, 1: string}|null
     */
    public function resolveLinkedOrLatestConfirmedBooking(CounsellorFollowup $followup): ?array
    {
        $linked = $this->resolveLinkedBooking($followup);
        if ($linked) {
            return $linked;
        }

        $studentId = (int) ($followup->student_user_id ?? 0);
        if ($studentId <= 0) {
            return null;
        }

        $language = LanguageCourseBooking::query()
            ->where('user_id', $studentId)
            ->where('status', BookingStatus::CONFIRMED_WITH_STUDENT)
            ->orderByDesc('id')
            ->first();

        if ($language) {
            return [$language, 'language_course'];
        }

        $online = OnlineCourseBooking::query()
            ->where('user_id', $studentId)
            ->where('status', BookingStatus::CONFIRMED_WITH_STUDENT)
            ->orderByDesc('id')
            ->first();

        if ($online) {
            return [$online, 'online_course'];
        }

        // Also accept bookings already past confirmed_with_student (still active course).
        foreach ([BookingStatus::CONFIRMED_WITH_SCHOOL, BookingStatus::READY_FOR_PAYMENT, BookingStatus::PAID] as $status) {
            $language = LanguageCourseBooking::query()
                ->where('user_id', $studentId)
                ->where('status', $status)
                ->orderByDesc('id')
                ->first();
            if ($language) {
                return [$language, 'language_course'];
            }
            $online = OnlineCourseBooking::query()
                ->where('user_id', $studentId)
                ->where('status', $status)
                ->orderByDesc('id')
                ->first();
            if ($online) {
                return [$online, 'online_course'];
            }
        }

        return null;
    }

    public function completeBookingForExtend(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        User $actor,
    ): void {
        $current = (string) $booking->status;
        if ($current === BookingStatus::COMPLETED || BookingStatus::isHiddenFromPortals($current)) {
            return;
        }

        try {
            app(BookingPaymentService::class)->updateStatus(
                $booking,
                $type,
                $actor,
                BookingStatus::COMPLETED,
                ['note' => 'Completed via follow-up extension.'],
                false,
                true,
            );
        } catch (\Throwable $e) {
            report($e);
        }
    }

    public function computeEndDate(mixed $startDate, mixed $weeks): ?string
    {
        if (! $startDate || $weeks === null || $weeks === '') {
            return null;
        }

        try {
            return Carbon::parse($startDate)->addWeeks((int) $weeks)->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }

    public function recomputeEndDateForUpdate(CounsellorFollowup $followup, array &$payload): void
    {
        if (! array_key_exists('start_date', $payload) && ! array_key_exists('weeks', $payload)) {
            return;
        }

        $start = array_key_exists('start_date', $payload)
            ? $payload['start_date']
            : optional($followup->start_date)->format('Y-m-d');
        $weeks = array_key_exists('weeks', $payload)
            ? $payload['weeks']
            : $followup->weeks;

        $payload['end_date'] = $this->computeEndDate($start, $weeks);
    }

    /** @return array<string, mixed> */
    private function snapshot(CounsellorFollowup $followup): array
    {
        $data = [];
        foreach (self::TRACKED_FIELDS as $field) {
            $value = $followup->{$field};
            if ($value instanceof Carbon) {
                $value = $value->format('Y-m-d');
            }
            $data[$field] = $value;
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $before
     * @param  array<string, mixed>  $after
     * @return array<string, array{before: mixed, after: mixed}>
     */
    private function diff(array $before, array $after): array
    {
        $changes = [];
        foreach (self::TRACKED_FIELDS as $field) {
            $b = $before[$field] ?? null;
            $a = $after[$field] ?? null;
            if ((string) $b !== (string) $a) {
                $changes[$field] = ['before' => $b, 'after' => $a];
            }
        }

        return $changes;
    }

    /** @param array<string, mixed>|null $changes */
    private function recordEvent(
        CounsellorFollowup $followup,
        ?User $actor,
        string $eventType,
        ?array $changes = null,
        ?string $message = null,
    ): void {
        CounsellorFollowupEvent::query()->create([
            'followup_id' => $followup->id,
            'actor_user_id' => $actor?->id,
            'event_type' => $eventType,
            'changes' => $changes,
            'message' => $message,
            'created_at' => now(),
        ]);
    }
}
