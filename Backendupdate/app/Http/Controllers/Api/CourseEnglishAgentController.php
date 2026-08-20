<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\BookingPaymentEvent;
use App\Models\ContactSubmission;
use App\Models\Country;
use App\Models\Role;
use App\Models\StudentSource;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\Agent\AgentBookingQueryService;
use App\Services\Agent\AgentStudentQueryService;
use App\Services\Referral\AgentReferralCodeRequestService;
use App\Services\Referral\ReferralService;
use App\Services\Profile\ProfileService;
use App\Services\Payout\PayoutService;
use App\Services\Staff\BookingDetailService;
use App\Services\Staff\BookingPdfService;
use App\Services\Staff\BookingQueryService;
use App\Services\Student\StudentSourceService;
use App\Support\AgentStudentPresenter;
use App\Support\BookingStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class CourseEnglishAgentController extends Controller
{
    public function __construct(
        private readonly ReferralService $referralService,
        private readonly AgentReferralCodeRequestService $referralCodeRequestService,
        private readonly ProfileService $profileService,
        private readonly PayoutService $payoutService,
        private readonly StudentSourceService $studentSourceService,
        private readonly AgentStudentPresenter $studentPresenter,
        private readonly AgentStudentQueryService $agentStudentQuery,
        private readonly AgentBookingQueryService $agentBookingQuery,
        private readonly BookingQueryService $bookingQuery,
        private readonly BookingDetailService $bookingDetail,
        private readonly BookingPdfService $bookingPdf,
    ) {
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $user->loadMissing([
            'profile.nationalityCountry',
            'profile.currentCountry',
            'profile.currentCity',
        ]);

        return response()->json([
            'success' => true,
            'data' => array_merge(
                $this->profileService->payload($user, $agent),
                ['referral_link' => $this->referralLink($agent)],
            ),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $data = $request->validate($this->profileService->profileRules($user));
        $user = $this->profileService->update($user, $data, $request);

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => array_merge(
                $this->profileService->payload($user, $agent),
                ['referral_link' => $this->referralLink($agent)],
            ),
        ]);
    }

    public function payouts(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);

        return response()->json([
            'success' => true,
            'data' => $this->payoutService->listForUser($user),
            'wallet' => $this->referralService->agentWalletSummary(
                $agent,
                $this->agentBookingQuery->bookingTotalsForAgent($agent),
            ),
        ]);
    }

    public function createPayout(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $data = $request->validate([
            'amount' => ['nullable', 'numeric', 'min:1'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $agent = $this->agentRecord($user);
        $payout = $this->payoutService->createForAgent(
            $user->fresh(['profile']),
            $agent,
            isset($data['amount']) ? (float) $data['amount'] : null,
            $data['notes'] ?? null,
        );

        return response()->json([
            'success' => true,
            'message' => 'Payout request submitted successfully.',
            'data' => $this->payoutService->serialize($payout),
        ], 201);
    }

    public function wallet(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $bookingTotals = $this->agentBookingQuery->bookingTotalsForAgent($agent);

        return response()->json([
            'success' => true,
            'data' => $this->referralService->agentWalletSummary($agent, $bookingTotals),
        ]);
    }

    public function commissions(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $page = max(1, (int) $request->query('page', 1));
        $perPage = max(1, min(50, (int) $request->query('per_page', 15)));
        $status = $request->query('status');

        $payload = $this->referralService->paginateAgentCommissions(
            $agent,
            $page,
            $perPage,
            is_string($status) ? $status : null,
        );

        return response()->json([
            'success' => true,
            'data' => $payload['data'],
            'meta' => $payload['meta'],
            'wallet' => $this->referralService->agentWalletSummary(
                $agent,
                $this->agentBookingQuery->bookingTotalsForAgent($agent),
            ),
        ]);
    }

    public function overview(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $studentsTotal = AgentStudent::query()->where('agent_id', $agent->id)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'students_total' => $studentsTotal,
                'referrals_active' => $agent->referral_code ? 1 : 0,
                'commission_percent' => $agent->commission_percent,
                'status' => $agent->status,
                'referral_code' => $agent->referral_code,
                'referral_link' => $this->referralLink($agent),
                'signups' => $studentsTotal,
            ],
        ]);
    }

    public function referrals(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $stats = $this->referralService->agentReferralStats($agent);
        $pendingRequest = $this->referralCodeRequestService->pendingForAgent($agent);

        return response()->json([
            'success' => true,
            'data' => array_merge($stats, [
                'pending_code_request' => $pendingRequest
                    ? $this->referralCodeRequestService->mapPayload($pendingRequest)
                    : null,
            ]),
        ]);
    }

    public function requestReferralCodeChange(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $data = $request->validate([
            'referral_code' => ['required', 'string', 'max:20'],
        ]);

        $agent = $this->agentRecord($user);
        $codeRequest = $this->referralCodeRequestService->submit($agent, $data['referral_code']);

        return response()->json([
            'success' => true,
            'message' => 'Referral code change request submitted for admin review.',
            'data' => [
                'request' => $this->referralCodeRequestService->mapPayload($codeRequest),
                'referral_stats' => $this->referralService->agentReferralStats($agent->fresh()),
            ],
        ], 201);
    }

    /** @deprecated Agents must submit a change request; kept for backwards compatibility. */
    public function updateReferralCode(Request $request): JsonResponse
    {
        return $this->requestReferralCodeChange($request);
    }

    public function refreshReferral(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $agent->update([
            'referral_code' => Str::upper(Str::random(8)),
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'referral_code' => $agent->referral_code,
                'referral_link' => $this->referralService->referralLinkForCode($agent->referral_code),
            ],
        ]);
    }

    public function students(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';
        $scope = trim((string) $request->query('scope', 'my'));

        $students = $this->agentStudentQuery->paginate($agent, $request);

        $data = $students->getCollection()->map(function ($record) use ($agent, $locale, $scope) {
            if ($scope === 'referrals' && $record instanceof User) {
                return $this->studentPresenter->mapReferralUser($record, $agent, $locale);
            }

            return $this->studentPresenter->map($record, $agent, $locale);
        })->values();

        return response()->json([
            'success' => true,
            'data' => $data,
            'meta' => [
                'current_page' => $students->currentPage(),
                'last_page' => $students->lastPage(),
                'per_page' => $students->perPage(),
                'total' => $students->total(),
                'scope' => $scope,
            ],
        ]);
    }

    public function listBookings(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $paginator = $this->agentBookingQuery->paginate($request, $agent);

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

    public function showStudent(Request $request, int $student): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';
        $scope = trim((string) $request->query('scope', 'my'));

        if ($scope === 'referrals') {
            $studentUser = User::query()
                ->where('role', 'lg_student')
                ->find($student);

            if (! $studentUser || ! $this->agentStudentQuery->referralStudentBelongsToAgent($agent, $studentUser->id)) {
                return response()->json(['success' => false, 'message' => 'Student not found.'], 404);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'student' => $this->studentPresenter->mapReferralUser($studentUser, $agent, $locale),
                    'bookings' => $this->agentBookingQuery->bookingsForUser($agent, $studentUser->id, true),
                ],
            ]);
        }

        $record = $this->studentPresenter->findOwnedRecord($agent, $student);

        if (!$record) {
            return response()->json(['success' => false, 'message' => 'Student not found.'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'student' => $this->studentPresenter->map($record, $agent, $locale),
                'bookings' => $this->agentBookingQuery->bookingsForStudent($agent, $record),
            ],
        ]);
    }

    public function showBooking(Request $request, string $type, int $id): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $booking = $this->bookingQuery->resolveWithRelations($type, $id);

        if (! $this->agentBookingQuery->agentCanAccess($booking, $agent)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $accessMode = $this->agentBookingQuery->accessModeForBooking($booking, $agent);
        $summaryOnly = $accessMode === 'summary';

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
                    'contact_name' => $summaryOnly ? null : $booking->contact_name,
                    'contact_email' => $summaryOnly ? null : $booking->contact_email,
                    'total_amount' => (float) $booking->total_amount,
                    'display_currency' => $booking->display_currency,
                    'created_at' => $booking->created_at?->toIso8601String(),
                    'access_mode' => $accessMode,
                ],
                'detail' => $summaryOnly ? null : $this->bookingDetail->payload($booking, $type),
                'status_labels' => BookingStatus::labels(),
                'documents' => $summaryOnly ? [] : [
                    'student_pdf_en' => "/agent/bookings/{$type}/{$booking->id}/pdf/student?lang=en",
                    'student_pdf_ar' => "/agent/bookings/{$type}/{$booking->id}/pdf/student?lang=ar",
                ],
                'events' => $summaryOnly ? [] : $events,
                'can_update_status' => false,
            ],
        ]);
    }

    public function bookingPdfStudent(Request $request, string $type, int $id): Response|JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $agent = $this->agentRecord($user);
        $booking = $this->bookingQuery->resolveWithRelations($type, $id);

        if (! $this->agentBookingQuery->agentCanAccess($booking, $agent)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        if ($this->agentBookingQuery->accessModeForBooking($booking, $agent) === 'summary') {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        return $this->bookingPdf->studentCopy(
            $booking,
            $type,
            'course_english',
            (string) $request->query('lang', 'en'),
        );
    }

    public function defaultStudentSource(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';
        $agent = $this->agentRecord($user);
        $source = $this->studentSourceService->findByCode(StudentSource::CODE_PLATFORM_AGENTS);

        return response()->json([
            'success' => true,
            'data' => $this->studentSourceService->mapSourcePayloadForUser($source, null, $locale, $agent),
        ]);
    }

    public function newStudent(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        if (! $request->filled('birth_date')) {
            $request->merge(['birth_date' => null]);
        }
        if (! $request->filled('phone')) {
            $request->merge(['phone' => null]);
        }
        if (! $request->filled('password')) {
            $request->merge(['password' => null]);
        }
        if (! $request->filled('email')) {
            $request->merge(['email' => null]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            'password' => ['nullable', 'string', 'min:8', 'max:72'],
            'phone' => ['nullable', 'string', 'max:50'],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'country' => ['nullable', 'string', 'max:255'],
        ]);

        $rawPhone = trim((string) ($data['phone'] ?? ''));
        $plainPassword = filled($data['password'] ?? null) ? (string) $data['password'] : null;
        $phone = $rawPhone !== '' ? \App\Support\PhoneNumber::normalize($rawPhone) : null;

        if ($rawPhone !== '' && ! $phone) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'phone' => ['Enter a valid mobile number.'],
            ]);
        }

        if ($plainPassword && ! $phone) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'phone' => ['Phone is required when setting a login password.'],
            ]);
        }

        if ($phone && ! $plainPassword) {
            // Contact-only phone is allowed; login account needs password too.
            $createAccount = false;
        } else {
            $createAccount = (bool) ($phone && $plainPassword);
        }

        if ($createAccount && User::query()->where('phone', $phone)->exists()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'phone' => ['This phone number is already registered.'],
            ]);
        }

        $email = filled($data['email'] ?? null) ? strtolower(trim((string) $data['email'])) : null;
        $birthDate = filled($data['birth_date'] ?? null) ? $data['birth_date'] : null;

        $agent = $this->agentRecord($user);
        $nationalityCountry = $this->resolveCountry($data['country'] ?? null);

        $payload = DB::transaction(function () use (
            $agent,
            $data,
            $user,
            $nationalityCountry,
            $birthDate,
            $phone,
            $email,
            $plainPassword,
            $createAccount,
        ) {
            $student = null;

            if ($createAccount) {
                $student = User::create([
                    'name' => $data['name'],
                    'email' => $email,
                    'phone' => $phone,
                    'status' => 'active',
                    'role' => 'lg_student',
                    'password' => Hash::make($plainPassword),
                ]);

                $roleId = Role::query()->where('slug', 'lg_student')->value('id');
                if ($roleId) {
                    $student->roles()->syncWithoutDetaching([$roleId]);
                }

                $this->studentSourceService->assignForAgentCreate($student, $user);

                UserProfile::query()->updateOrCreate(
                    ['user_id' => $student->id],
                    [
                        'date_of_birth' => $birthDate,
                        'nationality_country_id' => $nationalityCountry?->id,
                    ],
                );

                app(\App\Services\Staff\CounsellorFollowupService::class)
                    ->syncAutoFollowupForStudent(
                        $student->fresh(['studentSource', 'profile.studentSource']),
                        $user,
                    );
            }

            $record = AgentStudent::create([
                'agent_id' => $agent->id,
                'student_user_id' => $student?->id,
                'name' => $data['name'],
                'email' => $email,
                'phone' => $phone,
                'country' => $data['country'] ?? null,
                'birth_date' => $birthDate,
                'onboarding_token' => $createAccount ? Str::random(48) : null,
                'onboarding_token_expires_at' => $createAccount ? now()->addDays(7) : null,
            ]);

            return [
                'id' => $record->id,
                'student_user_id' => $record->student_user_id,
                'name' => $record->name,
                'email' => $record->email,
                'phone' => $record->phone,
                'country' => $record->country,
                'birth_date' => $birthDate,
                'has_account' => $createAccount,
                'onboarded_at' => optional($record->onboarded_at)->format('Y-m-d'),
            ];
        });

        $response = [
            'success' => true,
            'message' => $createAccount ? 'Student account created.' : 'Student added.',
            'data' => $payload,
        ];

        if ($createAccount) {
            $response['credentials'] = [
                'phone' => $phone,
                'password' => $plainPassword,
            ];
        }

        return response()->json($response, 201);
    }

    public function bookings(Request $request): JsonResponse
    {
        $user = $this->resolveAgentUser($request);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User is not an agent.'], 403);
        }

        $data = $request->validate([
            'student_id' => ['required', 'integer', 'exists:agent_students,id'],
            'course_type' => ['required', 'string', 'max:50'],
            'course_id' => ['required'],
            'course_title' => ['nullable', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'weeks' => ['required', 'integer', 'min:1'],
            'final_price' => ['required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
            'accommodation_id' => ['nullable'],
            'pickup_id' => ['nullable'],
            'insurance_id' => ['nullable'],
            'supplements_ids' => ['nullable', 'array'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $agent = $this->agentRecord($user);
        $student = AgentStudent::query()->where('agent_id', $agent->id)->find($data['student_id']);
        if (!$student) {
            return response()->json(['success' => false, 'message' => 'Student does not belong to this agent.'], 403);
        }

        $lead = ContactSubmission::create([
            'name' => $student->name,
            'email' => $student->email,
            'phone' => $student->phone,
            'subject' => 'CourseEnglish agent booking',
            'message' => json_encode([
                'source' => 'agent_booking',
                'agent_user_id' => $user->id,
                'agent_id' => $agent->id,
                'student_id' => $student->id,
                'payload' => $data,
            ], JSON_UNESCAPED_UNICODE),
            'status' => 'pending',
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'booking_id' => $lead->id,
                'status' => 'pending',
            ],
        ], 201);
    }

    private function resolveAgentUser(Request $request): ?User
    {
        $user = $request->user();

        if (!$user instanceof User) {
            return null;
        }

        return $user->hasRole('lg_agent') ? $user : null;
    }

    private function agentRecord(User $user): Agent
    {
        return Agent::firstOrCreate(
            ['user_id' => $user->id],
            [
                'referral_code' => Str::upper(Str::random(8)),
                'status' => 'pending',
            ]
        );
    }

    private function referralLink(Agent $agent): string
    {
        return $this->referralService->referralLinkForCode($agent->referral_code);
    }

    private function agentPayload(Agent $agent, User $user): array
    {
        return [
            'id' => $agent->id,
            'user_id' => $agent->user_id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $agent->phone ?: $user->phone,
            'company_name' => $agent->company_name,
            'status' => $agent->status,
            'referral_code' => $agent->referral_code,
            'referral_discount' => $agent->referral_discount,
            'commission_percent' => $agent->commission_percent,
            'referral_link' => $this->referralLink($agent),
            'verified_at' => $agent->verified_at,
            'role' => 'lg_agent',
        ];
    }

    private function resolveCountry(?string $value): ?Country
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        return Country::query()
            ->where('name', $value)
            ->orWhere('ar_name', $value)
            ->orWhere('slug', Str::slug($value))
            ->first();
    }
}
