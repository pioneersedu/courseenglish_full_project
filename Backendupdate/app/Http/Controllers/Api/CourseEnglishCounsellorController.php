<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BookingPaymentEvent;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Quotation;
use App\Models\ReferralCommission;
use App\Models\StudentSource;
use App\Models\User;
use App\Services\Profile\ProfileService;
use App\Services\Staff\BookingDetailService;
use App\Services\Staff\BookingPaymentService;
use App\Services\Staff\BookingPdfService;
use App\Services\Staff\BookingQueryService;
use App\Services\Staff\CounsellorBookingResolver;
use App\Services\Staff\QuotationService;
use App\Services\Staff\StaffStudentService;
use App\Services\LanguageCourse\LanguageCourseBookingService;
use App\Services\Staff\CounsellorFollowupService;
use App\Models\CounsellorFollowup;
use App\Services\Student\StudentSourceService;
use App\Support\BookingStatus;
use App\Support\QuotationStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class CourseEnglishCounsellorController extends Controller
{
    public function __construct(
        private readonly ProfileService $profileService,
        private readonly StaffStudentService $studentService,
        private readonly BookingQueryService $bookingQuery,
        private readonly BookingDetailService $bookingDetail,
        private readonly BookingPaymentService $bookingPayment,
        private readonly BookingPdfService $bookingPdf,
        private readonly QuotationService $quotationService,
        private readonly CounsellorBookingResolver $counsellorResolver,
        private readonly StudentSourceService $studentSourceService,
        private readonly LanguageCourseBookingService $languageBookingService,
        private readonly CounsellorFollowupService $followupService,
    ) {
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $user->loadMissing([
            'profile.nationalityCountry',
            'profile.currentCountry',
            'profile.currentCity',
        ]);

        return response()->json([
            'success' => true,
            'data' => $this->profileService->payload($user),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $data = $request->validate($this->profileService->profileRules($user));
        $user = $this->profileService->update($user, $data, $request);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $this->profileService->payload($user),
        ]);
    }

    public function overview(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $scope = $user->id;
        $statusCounts = $this->bookingQuery->countsByStatus($scope);

        return response()->json([
            'success' => true,
            'data' => [
                'student_count' => $this->studentService->countForStaff($scope),
                'pending_payments' => $this->bookingQuery->pendingPaymentCount($scope),
                'open_quotations' => $this->quotationService->countOpen($scope),
                'status_counts' => $statusCounts,
                'bookings_total' => array_sum($statusCounts),
            ],
        ]);
    }

    public function students(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $request->merge(['scope' => $request->query('scope', 'my')]);

        $students = $this->studentService->paginate($request, $user->id);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';
        $collection = $students->getCollection();
        $followupMap = $this->studentService->latestFollowupIdsForStudents($collection->pluck('id'));

        return response()->json([
            'success' => true,
            'data' => $collection
                ->map(fn (User $student) => $this->studentService->mapStudentPayload(
                    $student,
                    $user->id,
                    $locale,
                    ['latest_followup_id' => $followupMap[(int) $student->id] ?? null],
                ))
                ->values(),
            'meta' => [
                'current_page' => $students->currentPage(),
                'last_page' => $students->lastPage(),
                'per_page' => $students->perPage(),
                'total' => $students->total(),
                'scope' => $request->query('scope', 'my'),
            ],
        ]);
    }

    public function studentSources(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';
        $category = trim((string) $request->query('category', ''));

        $sources = match ($category) {
            StudentSource::CATEGORY_PARTNER => $this->studentSourceService->partnerSourcesForFilter(),
            StudentSource::CATEGORY_ORGANIC => $this->studentSourceService->sourcesByCategory(StudentSource::CATEGORY_ORGANIC),
            StudentSource::CATEGORY_STAFF => $this->studentSourceService->sourcesByCategory(StudentSource::CATEGORY_STAFF),
            default => $this->studentSourceService->selectableSources(),
        };

        return response()->json([
            'success' => true,
            'data' => $sources
                ->map(fn ($source) => $this->studentSourceService->mapSourcePayload($source, $locale))
                ->values(),
        ]);
    }

    public function updateStudent(Request $request, int $student): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $studentUser = User::query()->find($student);
        if (! $studentUser || $studentUser->role !== 'lg_student') {
            return response()->json(['success' => false, 'message' => 'Student not found.'], 404);
        }

        if (! $this->studentService->isMyStudent($user->id, $studentUser->id)) {
            return response()->json(['success' => false, 'message' => 'Only your own students can be edited.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($studentUser->id)],
            'phone' => ['nullable', 'string', 'max:50'],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'country' => ['nullable', 'string', 'max:255'],
            'student_source_id' => ['nullable', 'integer', 'exists:student_sources,id'],
        ]);

        if (array_key_exists('phone', $data) && filled($data['phone'])) {
            $phone = \App\Support\PhoneNumber::normalize($data['phone']);
            if (! $phone) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'phone' => ['Enter a valid mobile number.'],
                ]);
            }
            if (User::query()->where('phone', $phone)->where('id', '!=', $studentUser->id)->exists()) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'phone' => ['This phone number is already registered.'],
                ]);
            }
            $data['phone'] = $phone;
        }

        try {
            $updated = $this->studentService->updateStudent($studentUser, $data, $user->id);
        } catch (\InvalidArgumentException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        return response()->json([
            'success' => true,
            'message' => 'Student updated successfully.',
            'data' => $this->studentService->mapStudentPayload($updated, $user->id),
        ]);
    }

    public function newStudent(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
            'phone' => ['required', 'string', 'max:50'],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'country' => ['nullable', 'string', 'max:255'],
            'student_source_id' => ['required', 'integer', 'exists:student_sources,id'],
        ]);

        $phone = \App\Support\PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'phone' => ['Enter a valid mobile number.'],
            ]);
        }

        if (User::query()->where('phone', $phone)->exists()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'phone' => ['This phone number is already registered.'],
            ]);
        }

        $data['phone'] = $phone;
        if (empty($data['email'])) {
            $data['email'] = null;
        }

        $student = $this->studentService->createStudent($user, $data);

        return response()->json([
            'success' => true,
            'message' => 'Student account created.',
            'data' => $this->studentService->mapStudentPayload($student, $user->id),
            'credentials' => [
                'phone' => $student->phone,
                'password' => (string) $data['password'],
            ],
        ], 201);
    }

    public function showStudent(Request $request, int $student): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $studentUser = User::query()->find($student);
        if (! $studentUser || $studentUser->role !== 'lg_student') {
            return response()->json(['success' => false, 'message' => 'Student not found.'], 404);
        }

        if (! $this->counsellorResolver->counsellorCanViewStudent($user->id, $studentUser->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $isMine = $this->studentService->isMyStudent($user->id, $studentUser->id);
        $scope = $user->id;

        $languageBookings = LanguageCourseBooking::query()
            ->where('user_id', $studentUser->id)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            ->when(! $isMine, fn ($q) => $q->where('assigned_to', $scope))
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'type' => 'language_course',
                'reference_no' => $b->reference_no,
                'status' => $b->status,
                'total_amount' => (float) $b->total_amount,
                'display_currency' => $b->display_currency,
                'school_name' => $b->school?->name_en ?? $b->school?->name,
                'assigned_to' => $b->assigned_to,
                'can_manage' => (int) $b->assigned_to === $scope,
                'created_at' => $b->created_at?->toIso8601String(),
            ]);

        $onlineBookings = OnlineCourseBooking::query()
            ->where('user_id', $studentUser->id)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            ->when(! $isMine, fn ($q) => $q->where('assigned_to', $scope))
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'type' => 'online_course',
                'reference_no' => $b->reference_no,
                'status' => $b->status,
                'total_amount' => (float) $b->total_amount,
                'display_currency' => $b->display_currency,
                'school_name' => null,
                'assigned_to' => $b->assigned_to,
                'can_manage' => (int) $b->assigned_to === $scope,
                'created_at' => $b->created_at?->toIso8601String(),
            ]);

        $quotations = Quotation::query()
            ->where('student_user_id', $studentUser->id)
            ->where('assigned_to', $scope)
            ->latest('id')
            ->get()
            ->map(fn (Quotation $q) => $this->serializeQuotation($q));

        return response()->json([
            'success' => true,
            'data' => [
                'student' => $this->studentService->mapStudentPayload(
                    $studentUser->fresh(['profile.nationalityCountry', 'profile.studentSource']),
                    $user->id,
                    $request->query('locale', 'en') === 'ar' ? 'ar' : 'en',
                ),
                'is_mine' => $isMine,
                'can_edit' => $isMine,
                'bookings' => $languageBookings->concat($onlineBookings)->sortByDesc('created_at')->values(),
                'quotations' => $quotations,
            ],
        ]);
    }

    public function bookings(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $paginator = $this->bookingQuery->paginate($request, $user->id);

        return response()->json([
            'success' => true,
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function showBooking(Request $request, string $type, int $id): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveWithRelations($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $events = BookingPaymentEvent::query()
            ->where('booking_type', $type)
            ->where('booking_id', $booking->id)
            ->with('user')
            ->latest('id')
            ->get()
            ->map(fn (BookingPaymentEvent $event) => [
                'id' => $event->id,
                'old_status' => $event->old_status,
                'old_status_label' => $event->old_status ? BookingStatus::label($event->old_status) : null,
                'new_status' => $event->new_status,
                'new_status_label' => BookingStatus::label($event->new_status),
                'note' => $event->note,
                'user_name' => $event->user?->name,
                'created_at' => $event->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'success' => true,
            'data' => [
                'booking' => [
                    'id' => $booking->id,
                    'type' => $type,
                    'reference_no' => $booking->reference_no,
                    'status' => $booking->status,
                    'status_label' => BookingStatus::label($booking->status),
                    'contact_name' => $booking->contact_name,
                    'contact_email' => $booking->contact_email,
                    'total_amount' => (float) $booking->total_amount,
                    'display_currency' => $booking->display_currency,
                    'created_at' => $booking->created_at?->toIso8601String(),
                ],
                'detail' => $this->bookingDetail->payload($booking, $type),
                'school_detail' => $this->bookingDetail->payload($booking, $type, true),
                'allowed_transitions' => $this->bookingPayment->allowedTransitions($booking->status, false, true),
                'status_labels' => BookingStatus::labels(),
                'documents' => [
                    'student_pdf_en' => "/counselor/bookings/{$type}/{$booking->id}/pdf/student?lang=en",
                    'student_pdf_ar' => "/counselor/bookings/{$type}/{$booking->id}/pdf/student?lang=ar",
                    'student_no_discount_pdf_en' => "/counselor/bookings/{$type}/{$booking->id}/pdf/student-no-discount?lang=en",
                    'student_no_discount_pdf_ar' => "/counselor/bookings/{$type}/{$booking->id}/pdf/student-no-discount?lang=ar",
                    'school_pdf_en' => "/counselor/bookings/{$type}/{$booking->id}/pdf/school?lang=en",
                    'school_pdf_ar' => "/counselor/bookings/{$type}/{$booking->id}/pdf/school?lang=ar",
                ],
                'events' => $events,
            ],
        ]);
    }

    public function bookingPdfStudent(Request $request, string $type, int $id): Response|JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveWithRelations($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return $this->bookingPdf->studentCopy(
            $booking,
            $type,
            'course_english',
            (string) $request->query('lang', 'en'),
        );
    }

    public function bookingPdfSchool(Request $request, string $type, int $id): Response|JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveWithRelations($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return $this->bookingPdf->schoolCopy(
            $booking,
            $type,
            'course_english',
            (string) $request->query('lang', 'en'),
        );
    }

    public function bookingPdfStudentNoDiscount(Request $request, string $type, int $id): Response|JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveWithRelations($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return $this->bookingPdf->studentNoDiscountCopy(
            $booking,
            $type,
            'course_english',
            (string) $request->query('lang', 'en'),
        );
    }

    public function quotationPdf(Request $request, int $quotation): Response|JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = Quotation::query()->with(['student', 'school'])->find($quotation);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Quotation not found.'], 404);
        }

        if ((int) $model->assigned_to !== $user->id && (int) $model->created_by !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return $this->bookingPdf->quotationProforma(
            $model,
            'course_english',
            (string) $request->query('lang', $request->query('locale', 'en')),
        );
    }

    public function updateBookingStatus(Request $request, string $type, int $id): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveModel($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(BookingStatus::ALL)],
            'payment_method' => ['nullable', 'string', 'max:50'],
            'payment_reference' => ['nullable', 'string', 'max:255'],
            'payment_notes' => ['nullable', 'string'],
            'note' => ['nullable', 'string'],
        ]);

        $updated = $this->bookingPayment->updateStatus(
            $booking,
            $type,
            $user,
            $data['status'],
            $data,
            false,
            true,
        );

        return response()->json([
            'success' => true,
            'message' => 'Booking updated.',
            'data' => [
                'id' => $updated->id,
                'status' => $updated->status,
            ],
        ]);
    }

    public function updateBookingSchedule(Request $request, string $type, int $id): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveModel($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        if (BookingStatus::isHiddenFromPortals((string) $booking->status)) {
            return response()->json(['success' => false, 'message' => 'Cannot edit a rejected or cancelled booking.'], 422);
        }

        $data = $request->validate([
            'start_date' => ['required', 'date'],
            'weeks' => ['required', 'integer', 'min:0', 'max:104'],
        ]);

        $startDate = (string) $data['start_date'];
        $weeks = (int) $data['weeks'];

        if ($booking instanceof LanguageCourseBooking && in_array($type, ['language_course', 'language'], true)) {
            $updated = $this->languageBookingService->amendSchedule($booking, $startDate, $weeks);
        } else {
            $booking->start_date = $startDate;
            $booking->weeks = $weeks;
            $booking->save();
            $updated = $booking->fresh();
        }

        // Keep linked follow-up Course period in sync when this booking is attached.
        $bookingType = in_array($type, ['online_course', 'online'], true) ? 'online_course' : 'language_course';
        $linkedFollowups = CounsellorFollowup::query()
            ->where('linked_booking_type', $bookingType)
            ->where('linked_booking_id', $updated->id)
            ->whereNotIn('status', \App\Support\CounsellorFollowupStatus::TERMINAL)
            ->get();

        $schoolLabel = $this->followupService->resolveAgreedSchoolCourseLabel($updated);
        $endDate = $this->followupService->computeEndDate($startDate, $weeks);

        foreach ($linkedFollowups as $followup) {
            $followup->start_date = $startDate;
            $followup->weeks = $weeks;
            $followup->end_date = $endDate;
            if (filled($schoolLabel)) {
                $followup->school_name = $schoolLabel;
            }
            $followup->save();
        }

        return response()->json([
            'success' => true,
            'message' => 'Booking schedule updated.',
            'data' => [
                'id' => $updated->id,
                'type' => $bookingType,
                'start_date' => optional($updated->start_date)->format('Y-m-d'),
                'weeks' => $updated->weeks,
                'total_amount' => (float) $updated->total_amount,
                'display_currency' => $updated->display_currency,
                'status' => $updated->status,
                'status_label' => BookingStatus::label((string) $updated->status),
            ],
        ]);
    }

    public function destroyBooking(Request $request, string $type, int $id): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $booking = $this->bookingQuery->resolveModel($type, $id);
        if (! $this->bookingQuery->userCanAccess($booking, $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $bookingType = in_array($type, ['online_course', 'online'], true) ? 'online_course' : 'language_course';
        $status = (string) $booking->status;

        if ($status !== BookingStatus::PENDING) {
            return response()->json([
                'success' => false,
                'message' => 'Only pending quotes can be deleted.',
            ], 422);
        }

        $studentId = (int) $booking->user_id;
        if ($studentId < 1) {
            return response()->json([
                'success' => false,
                'message' => 'This quote is not linked to a student.',
            ], 422);
        }

        $languageSiblings = LanguageCourseBooking::query()
            ->where('user_id', $studentId)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            ->get(['id', 'status'])
            ->map(fn (LanguageCourseBooking $b) => [
                'type' => 'language_course',
                'id' => (int) $b->id,
                'status' => (string) $b->status,
            ]);

        $onlineSiblings = OnlineCourseBooking::query()
            ->where('user_id', $studentId)
            ->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS)
            ->get(['id', 'status'])
            ->map(fn (OnlineCourseBooking $b) => [
                'type' => 'online_course',
                'id' => (int) $b->id,
                'status' => (string) $b->status,
            ]);

        $visible = $languageSiblings->concat($onlineSiblings)->values();

        if ($visible->count() <= 1) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete the only remaining quote for this student.',
            ], 422);
        }

        $hasConfirmedSibling = $visible->contains(function (array $row) use ($bookingType, $booking) {
            if ($row['type'] === $bookingType && $row['id'] === (int) $booking->id) {
                return false;
            }

            return BookingStatus::isConfirmedOrFurther($row['status']);
        });

        if (! $hasConfirmedSibling) {
            return response()->json([
                'success' => false,
                'message' => 'Confirm another quote with the student before deleting this one.',
            ], 422);
        }

        BookingPaymentEvent::query()
            ->where('booking_type', $bookingType)
            ->where('booking_id', $booking->id)
            ->delete();

        ReferralCommission::query()
            ->where('booking_type', $bookingType)
            ->where('booking_id', $booking->id)
            ->delete();

        Quotation::query()
            ->where('converted_booking_type', $bookingType)
            ->where('converted_booking_id', $booking->id)
            ->update([
                'converted_booking_type' => null,
                'converted_booking_id' => null,
            ]);

        CounsellorFollowup::query()
            ->where('linked_booking_type', $bookingType)
            ->where('linked_booking_id', $booking->id)
            ->update([
                'linked_booking_type' => null,
                'linked_booking_id' => null,
            ]);

        $reference = $booking->reference_no;
        $booking->delete();

        return response()->json([
            'success' => true,
            'message' => 'Quote deleted.',
            'data' => [
                'id' => $id,
                'type' => $bookingType,
                'reference_no' => $reference,
            ],
        ]);
    }

    public function quotations(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $paginator = $this->quotationService->paginate($request, $user->id);

        return response()->json([
            'success' => true,
            'data' => $paginator->getCollection()->map(fn (Quotation $q) => $this->serializeQuotation($q))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function showQuotation(Request $request, int $quotation): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = Quotation::query()->with(['student', 'school', 'assignee'])->find($quotation);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Quotation not found.'], 404);
        }

        if ((int) $model->assigned_to !== $user->id && (int) $model->created_by !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $this->serializeQuotation($model, true),
        ]);
    }

    public function sendQuotation(Request $request, int $quotation): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = Quotation::query()->find($quotation);
        if (! $model || ((int) $model->assigned_to !== $user->id && (int) $model->created_by !== $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $request->validate([
            'valid_until' => ['nullable', 'date'],
        ]);

        $updated = $this->quotationService->markSent($model, $data['valid_until'] ?? null);

        return response()->json([
            'success' => true,
            'message' => 'Quotation marked as sent.',
            'data' => $this->serializeQuotation($updated),
        ]);
    }

    public function convertQuotation(Request $request, int $quotation): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = Quotation::query()->find($quotation);
        if (! $model || ((int) $model->assigned_to !== $user->id && (int) $model->created_by !== $user->id)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $booking = $this->quotationService->convertToBooking($model, $user);

        return response()->json([
            'success' => true,
            'message' => 'Quotation converted to booking.',
            'data' => [
                'booking_id' => $booking->id,
                'booking_type' => $model->converted_booking_type,
                'reference_no' => $booking->reference_no,
            ],
        ]);
    }

    private function resolveCounsellor(Request $request): ?User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return null;
        }

        return $user->hasRole('counsellor') ? $user : null;
    }

    /** @return array<string, mixed> */
    private function serializeQuotation(Quotation $quotation, bool $detailed = false): array
    {
        $payload = [
            'id' => $quotation->id,
            'reference_no' => $quotation->reference_no,
            'status' => $quotation->status,
            'booking_type' => $quotation->booking_type,
            'student_user_id' => $quotation->student_user_id,
            'student_name' => $quotation->student?->name,
            'student_email' => $quotation->student?->email,
            'school_name' => $quotation->school?->name_en ?? $quotation->school?->name,
            'total_amount' => (float) $quotation->total_amount,
            'display_currency' => $quotation->display_currency,
            'valid_until' => optional($quotation->valid_until)->format('Y-m-d'),
            'created_at' => $quotation->created_at?->toIso8601String(),
            'can_send' => in_array($quotation->status, [QuotationStatus::DRAFT], true),
            'can_convert' => in_array($quotation->status, [QuotationStatus::DRAFT, QuotationStatus::SENT, QuotationStatus::ACCEPTED], true)
                && ! $quotation->converted_booking_id,
            'pdf_url' => "/counselor/quotations/{$quotation->id}/pdf",
            'pdf_en' => "/counselor/quotations/{$quotation->id}/pdf?lang=en",
            'pdf_ar' => "/counselor/quotations/{$quotation->id}/pdf?lang=ar",
        ];

        if ($detailed) {
            $payload['notes'] = $quotation->notes;
            $payload['selection_snapshot'] = $quotation->selection_snapshot;
            $payload['pricing_snapshot'] = $quotation->pricing_snapshot;
            $payload['converted_booking_type'] = $quotation->converted_booking_type;
            $payload['converted_booking_id'] = $quotation->converted_booking_id;
        }

        return $payload;
    }
}
