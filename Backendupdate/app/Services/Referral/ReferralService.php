<?php

namespace App\Services\Referral;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\ReferralAttribution;
use App\Models\ReferralClick;
use App\Models\ReferralCommission;
use App\Models\ReferralProgramSetting;
use App\Models\User;
use App\Support\BookingStatus;
use App\Support\CurrencyConverter;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ReferralService
{
    public function __construct(
        private readonly CurrencyConverter $currencyConverter,
    ) {
    }

    public function referralLinkForCode(string $code): string
    {
        $frontend = rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');

        return $frontend . '/?ref=' . urlencode($code);
    }

    public function ensureStudentReferralCode(User $user): string
    {
        if ($user->referral_code) {
            return $user->referral_code;
        }

        do {
            $code = Str::upper(Str::random(8));
        } while (! $this->isCodeAvailable($code));

        $user->forceFill(['referral_code' => $code])->save();

        return $code;
    }

    public function isCodeAvailable(string $code, ?int $excludeAgentId = null, ?int $excludeUserId = null): bool
    {
        $normalized = Str::upper(trim($code));
        if (strlen($normalized) < 4) {
            return false;
        }

        $userExists = User::query()
            ->where('referral_code', $normalized)
            ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->exists();

        if ($userExists) {
            return false;
        }

        $agentQuery = Agent::query()->where(function ($q) use ($normalized) {
            $q->where('referral_code', $normalized)
                ->orWhere('referral_slug', Str::lower($normalized));
        });

        if ($excludeAgentId) {
            $agentQuery->where('id', '!=', $excludeAgentId);
        }

        return ! $agentQuery->exists();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function resolveCode(string $code): ?array
    {
        $normalized = Str::upper(trim($code));
        $slug = Str::lower(trim($code));

        if ($normalized === '') {
            return null;
        }

        $student = User::query()
            ->where('referral_code', $normalized)
            ->where('status', 'active')
            ->whereNotNull('referral_joined_at')
            ->first();

        if ($student) {
            $settings = $this->settingsFor('student');

            return [
                'referrer_type' => 'student',
                'referrer_user_id' => $student->id,
                'referrer_agent_id' => null,
                'referral_code' => $student->referral_code,
                'referrer_name' => $student->name,
                'discount_percent' => (float) $settings->discount_value,
                'commission_percent' => (float) $settings->commission_value,
            ];
        }

        $agent = Agent::query()
            ->where(function ($q) use ($normalized, $slug) {
                $q->where('referral_code', $normalized)
                    ->orWhere('referral_slug', $slug);
            })
            ->whereIn('status', ['active', 'approved'])
            ->with('user')
            ->first();

        if ($agent) {
            $global = $this->settingsFor('agent');
            $discount = $agent->referral_discount > 0 ? (float) $agent->referral_discount : (float) $global->discount_value;
            $commission = $agent->commission_percent > 0 ? (float) $agent->commission_percent : (float) $global->commission_value;

            return [
                'referrer_type' => 'agent',
                'referrer_user_id' => null,
                'referrer_agent_id' => $agent->id,
                'referral_code' => $agent->referral_code,
                'referrer_name' => $agent->company_name ?: $agent->user?->name,
                'discount_percent' => $discount,
                'commission_percent' => $commission,
            ];
        }

        return null;
    }

    public function trackClick(string $code, ?Request $request = null, ?string $landingPath = null): ?array
    {
        $resolved = $this->resolveCode($code);
        if (! $resolved) {
            return null;
        }

        ReferralClick::create([
            'referral_code' => $resolved['referral_code'],
            'referrer_type' => $resolved['referrer_type'],
            'referrer_user_id' => $resolved['referrer_user_id'],
            'referrer_agent_id' => $resolved['referrer_agent_id'],
            'ip_address' => $request?->ip(),
            'landing_path' => $landingPath,
            'created_at' => now(),
        ]);

        $settings = $this->settingsFor($resolved['referrer_type'] === 'agent' ? 'agent' : 'student');

        return array_merge($resolved, [
            'cookie_ttl_days' => (int) $settings->cookie_ttl_days,
            'referral_link' => $this->referralLinkForCode($resolved['referral_code']),
        ]);
    }

    public function attributeUser(User $user, string $code, string $source = 'link'): ?ReferralAttribution
    {
        if ($user->referred_by_type || ReferralAttribution::query()->where('referred_user_id', $user->id)->exists()) {
            return ReferralAttribution::query()->where('referred_user_id', $user->id)->first();
        }

        $resolved = $this->resolveCode($code);
        if (! $resolved) {
            return null;
        }

        if ($resolved['referrer_type'] === 'student' && (int) $resolved['referrer_user_id'] === (int) $user->id) {
            return null;
        }

        if ($resolved['referrer_type'] === 'agent') {
            $agent = Agent::find($resolved['referrer_agent_id']);
            if ($agent && (int) $agent->user_id === (int) $user->id) {
                return null;
            }
        }

        return DB::transaction(function () use ($user, $resolved, $source) {
            $attribution = ReferralAttribution::create([
                'referred_user_id' => $user->id,
                'referrer_type' => $resolved['referrer_type'],
                'referrer_user_id' => $resolved['referrer_user_id'],
                'referrer_agent_id' => $resolved['referrer_agent_id'],
                'referral_code' => $resolved['referral_code'],
                'source' => $source,
                'status' => 'pending',
            ]);

            $user->forceFill([
                'referred_by_type' => $resolved['referrer_type'],
                'referred_by_user_id' => $resolved['referrer_user_id'],
                'referred_by_agent_id' => $resolved['referrer_agent_id'],
                'referral_code_used' => $resolved['referral_code'],
                'referred_at' => now(),
            ])->save();

            ReferralClick::query()
                ->where('referral_code', $resolved['referral_code'])
                ->where('converted', false)
                ->latest('id')
                ->limit(1)
                ->update(['converted' => true, 'converted_user_id' => $user->id]);

            return $attribution;
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function resolveBookingReferral(
        User $user,
        float $subtotal,
        string $bookingType,
        ?string $explicitCode = null,
        ?float $commissionableSubtotal = null,
    ): array
    {
        $empty = [
            'discount_amount' => 0.0,
            'referral_code' => null,
            'referrer_type' => null,
            'referrer_user_id' => null,
            'referrer_agent_id' => null,
            'commission_percent' => 0.0,
            'commission_amount' => 0.0,
        ];

        if ($subtotal <= 0) {
            return $empty;
        }

        $commissionableSubtotal = $commissionableSubtotal ?? $subtotal;
        if ($commissionableSubtotal <= 0) {
            return $empty;
        }

        $attribution = ReferralAttribution::query()->where('referred_user_id', $user->id)->first();

        if (! $attribution && $explicitCode) {
            $this->attributeUser($user, $explicitCode, 'code');
            $attribution = ReferralAttribution::query()->where('referred_user_id', $user->id)->first();
        }

        if (! $attribution) {
            return $empty;
        }

        $scope = $attribution->referrer_type === 'agent' ? 'agent' : 'student';
        $settings = $this->settingsFor($scope);

        if (! $settings->is_active) {
            return $empty;
        }

        $appliesTo = $settings->applies_to ?? ['language_courses', 'online_courses'];
        if (! in_array($bookingType, $appliesTo, true)) {
            return $empty;
        }

        if ($user->referred_at && $settings->attribution_window_days) {
            $referredAt = $user->referred_at instanceof Carbon
                ? $user->referred_at
                : Carbon::parse($user->referred_at);
            $expires = $referredAt->copy()->addDays((int) $settings->attribution_window_days);
            if (now()->gt($expires)) {
                return $empty;
            }
        }

        if ($subtotal < (float) $settings->min_booking_amount) {
            return $empty;
        }

        $discountPercent = (float) $settings->discount_value;
        $commissionPercent = (float) $settings->commission_value;

        if ($attribution->referrer_type === 'agent' && $attribution->referrer_agent_id) {
            $agent = Agent::find($attribution->referrer_agent_id);
            if ($agent) {
                if ($agent->referral_discount > 0) {
                    $discountPercent = (float) $agent->referral_discount;
                }
                if ($agent->commission_percent > 0) {
                    $commissionPercent = (float) $agent->commission_percent;
                }
            }
        }

        $discountAmount = round($subtotal * $discountPercent / 100, 2);
        if ($settings->max_discount_amount) {
            $discountAmount = min($discountAmount, (float) $settings->max_discount_amount);
        }

        // Commission is based on tuition paid after school/course discount only.
        $commissionBase = max(0, $commissionableSubtotal);
        $commissionAmount = round($commissionBase * $commissionPercent / 100, 2);
        if ($settings->max_commission_amount) {
            $commissionAmount = min($commissionAmount, (float) $settings->max_commission_amount);
        }

        return [
            'discount_amount' => $discountAmount,
            'referral_code' => $attribution->referral_code,
            'referrer_type' => $attribution->referrer_type,
            'referrer_user_id' => $attribution->referrer_user_id,
            'referrer_agent_id' => $attribution->referrer_agent_id,
            'commission_percent' => $commissionPercent,
            'commission_amount' => $commissionAmount,
        ];
    }

    /**
     * Commission for agent-created (managed) students when no referral attribution exists.
     *
     * @return array<string, mixed>
     */
    public function resolveManagedAgentCommission(
        User $user,
        ?int $bookedByAgentId,
        float $commissionableSubtotal,
        string $bookingType,
    ): array {
        $empty = [
            'discount_amount' => 0.0,
            'referral_code' => null,
            'referrer_type' => null,
            'referrer_user_id' => null,
            'referrer_agent_id' => null,
            'commission_percent' => 0.0,
            'commission_amount' => 0.0,
        ];

        if ($commissionableSubtotal <= 0) {
            return $empty;
        }

        $agent = null;
        if ($bookedByAgentId) {
            $agent = Agent::query()->find($bookedByAgentId);
        }

        if (! $agent) {
            $managed = AgentStudent::query()
                ->where('student_user_id', $user->id)
                ->orderByDesc('id')
                ->first();
            if ($managed) {
                $agent = Agent::query()->find($managed->agent_id);
            }
        }

        if (! $agent) {
            return $empty;
        }

        // Callers already fall through here only when referral resolve returned no commission.
        // Do not bail just because an attribution row exists — that path may have failed
        // (inactive settings, window, min amount, etc.) and managed commission should still apply.

        $settings = $this->settingsFor('agent');
        if (! $settings->is_active) {
            return $empty;
        }

        $appliesTo = $settings->applies_to ?? ['language_courses', 'online_courses'];
        if (! in_array($bookingType, $appliesTo, true)) {
            return $empty;
        }

        if ($commissionableSubtotal < (float) $settings->min_booking_amount) {
            return $empty;
        }

        $commissionPercent = $agent->commission_percent > 0
            ? (float) $agent->commission_percent
            : (float) $settings->commission_value;

        $commissionAmount = round($commissionableSubtotal * $commissionPercent / 100, 2);
        if ($settings->max_commission_amount) {
            $commissionAmount = min($commissionAmount, (float) $settings->max_commission_amount);
        }

        if ($commissionAmount <= 0) {
            return $empty;
        }

        return [
            'discount_amount' => 0.0,
            'referral_code' => $agent->referral_code,
            'referrer_type' => 'agent',
            'referrer_user_id' => $agent->user_id,
            'referrer_agent_id' => $agent->id,
            'commission_percent' => $commissionPercent,
            'commission_amount' => $commissionAmount,
        ];
    }

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function paginateAgentCommissions(Agent $agent, int $page = 1, int $perPage = 15, ?string $status = null): array
    {
        $query = ReferralCommission::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->with('referredUser:id,name')
            ->latest('id');

        $paginator = $query->paginate($perPage, ['*'], 'page', max(1, $page));

        $rows = $paginator->getCollection()->map(function (ReferralCommission $commission) {
            $bookingStatus = $this->resolveCommissionBookingStatus($commission);
            $displayStatus = $this->mapCommissionDisplayStatus($commission, $bookingStatus);
            $tuitionTotal = $this->resolveCommissionTuitionTotal($commission);

            return [
                'id' => $commission->id,
                'student_name' => $commission->referredUser?->name,
                'student_user_id' => $commission->referred_user_id,
                'booking_id' => $commission->booking_id,
                'booking_reference' => $commission->booking_reference,
                'booking_type' => $commission->booking_type,
                'booking_total' => (float) $commission->booking_total,
                'tuition_total' => $tuitionTotal,
                'booking_status' => $bookingStatus,
                'commission_percent' => (float) $commission->commission_percent,
                'commission_amount' => (float) $commission->commission_amount,
                'currency' => $commission->currency,
                'status' => $displayStatus,
                'ledger_status' => $commission->status,
                'created_at' => optional($commission->created_at)->toIso8601String(),
            ];
        })->values();

        if ($status) {
            $normalized = strtolower(trim($status));
            $rows = $rows->filter(fn (array $row) => $row['status'] === $normalized)->values();
        }

        return [
            'data' => $rows->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $status ? $rows->count() : $paginator->total(),
            ],
        ];
    }

    public function agentWalletSummary(Agent $agent, array $bookingTotals = []): array
    {
        $wallet = $this->recalculateAgentWallet($agent);

        return [
            'currency' => 'GBP',
            'students_paid_total' => (float) ($bookingTotals['students_paid_total'] ?? 0),
            'students_unpaid_total' => (float) ($bookingTotals['students_unpaid_total'] ?? 0),
            'students_paid_by_currency' => $bookingTotals['students_paid_by_currency'] ?? [],
            'students_unpaid_by_currency' => $bookingTotals['students_unpaid_by_currency'] ?? [],
            'commission_total_earned' => $wallet['earned'],
            'commission_available' => $wallet['available'],
            'payouts_paid_total' => $wallet['payouts_paid'],
            'payouts_pending_total' => $wallet['payouts_pending'],
            'commission_percent' => $agent->commission_percent > 0
                ? (float) $agent->commission_percent
                : (float) $this->settingsFor('agent')->commission_value,
        ];
    }

    private function resolveCommissionBookingStatus(ReferralCommission $commission): ?string
    {
        if ($commission->booking_type === 'language_course') {
            return LanguageCourseBooking::query()->whereKey($commission->booking_id)->value('status');
        }

        if ($commission->booking_type === 'online_course') {
            return OnlineCourseBooking::query()->whereKey($commission->booking_id)->value('status');
        }

        return null;
    }

    private function mapCommissionDisplayStatus(ReferralCommission $commission, ?string $bookingStatus): string
    {
        if ($commission->status === 'paid' || $commission->paid_at) {
            return 'paid';
        }

        $paidStatuses = [BookingStatus::PAID, BookingStatus::COMPLETED];
        if ($bookingStatus && in_array($bookingStatus, $paidStatuses, true)) {
            return 'confirmed';
        }

        return 'pending';
    }

    /**
     * @param  object  $booking  LanguageCourseBooking|OnlineCourseBooking
     */
    public function recordBookingCommission(object $booking, string $bookingType, array $referralData, User $referredUser): void
    {
        if (($referralData['commission_amount'] ?? 0) <= 0) {
            return;
        }

        if (ReferralCommission::query()
            ->where('booking_type', $bookingType)
            ->where('booking_id', $booking->id)
            ->exists()) {
            return;
        }

        DB::transaction(function () use ($booking, $bookingType, $referralData, $referredUser) {
            $sourceCurrency = strtoupper((string) ($booking->display_currency ?? 'GBP'));
            $nativeAmount = (float) $referralData['commission_amount'];
            $isAgent = ($referralData['referrer_type'] ?? null) === 'agent';

            // Agent wallet is GBP-only: convert any non-GBP commission via exchange rates.
            $ledgerAmount = $nativeAmount;
            $ledgerCurrency = $sourceCurrency ?: 'GBP';
            if ($isAgent) {
                $ledgerAmount = $this->toGbp($nativeAmount, $sourceCurrency);
                $ledgerCurrency = 'GBP';
            }

            ReferralCommission::create([
                'referrer_type' => $referralData['referrer_type'],
                'referrer_user_id' => $referralData['referrer_user_id'],
                'referrer_agent_id' => $referralData['referrer_agent_id'],
                'referred_user_id' => $referredUser->id,
                'booking_type' => $bookingType,
                'booking_id' => $booking->id,
                'booking_reference' => $booking->reference_no,
                'booking_total' => $this->resolveCommissionableBookingTotal($booking, $bookingType),
                'discount_given' => (float) ($referralData['discount_amount'] ?? 0),
                'commission_percent' => (float) $referralData['commission_percent'],
                'commission_amount' => $ledgerAmount,
                'currency' => $ledgerCurrency,
                'status' => 'approved',
                'payable_at' => now(),
            ]);

            if ($referralData['referrer_type'] === 'student' && $referralData['referrer_user_id']) {
                User::query()->where('id', $referralData['referrer_user_id'])->update([
                    'referral_commission_balance' => DB::raw('referral_commission_balance + ' . $nativeAmount),
                    'referral_commission_total' => DB::raw('referral_commission_total + ' . $nativeAmount),
                ]);
            }

            // Agent wallet is credited only when the related booking is paid/completed
            // (see recalculateAgentWallet). Commission rows are still stored for history.
            if ($isAgent && $referralData['referrer_agent_id']) {
                $agent = Agent::query()->find($referralData['referrer_agent_id']);
                if ($agent) {
                    $this->recalculateAgentWallet($agent);
                }
            }

            ReferralAttribution::query()
                ->where('referred_user_id', $referredUser->id)
                ->where('status', 'pending')
                ->update([
                    'status' => 'qualified',
                    'qualified_at' => now(),
                    'first_booking_type' => $bookingType,
                    'first_booking_id' => $booking->id,
                ]);
        });
    }

    /**
     * @param  object  $booking  LanguageCourseBooking|OnlineCourseBooking
     */
    private function resolveCommissionableBookingTotal(object $booking, string $bookingType): float
    {
        if ($bookingType === 'language_course') {
            $courseTotal = (float) ($booking->course_total ?? 0);
            $courseDiscount = (float) ($booking->course_discount_amount ?? 0);

            if ($courseTotal > 0) {
                return round(max(0, $courseTotal - $courseDiscount), 2);
            }
        }

        if ($bookingType === 'online_course') {
            $courseFee = (float) ($booking->course_fee ?? 0);
            if ($courseFee > 0) {
                return round($courseFee, 2);
            }
        }

        return round((float) ($booking->total_amount ?? 0), 2);
    }

    private function resolveCommissionTuitionTotal(ReferralCommission $commission): float
    {
        if ($commission->booking_type === 'language_course') {
            $booking = LanguageCourseBooking::query()
                ->select(['course_total', 'course_discount_amount'])
                ->find($commission->booking_id);

            if ($booking) {
                return round(max(0, (float) $booking->course_total - (float) $booking->course_discount_amount), 2);
            }
        }

        if ($commission->booking_type === 'online_course') {
            $booking = OnlineCourseBooking::query()
                ->select(['course_fee'])
                ->find($commission->booking_id);

            if ($booking) {
                return round((float) ($booking->course_fee ?? 0), 2);
            }
        }

        return round((float) $commission->booking_total, 2);
    }

    /**
     * Convert an amount to GBP using exchange rates (no conversion fee).
     */
    public function toGbp(float $amount, ?string $fromCurrency): float
    {
        $from = strtoupper(trim((string) ($fromCurrency ?: 'GBP')));
        if ($from === '' || $from === 'GBP') {
            return round($amount, 2);
        }

        $converted = $this->currencyConverter->convert($amount, $from, 'GBP', false);
        if ($converted === null) {
            throw ValidationException::withMessages([
                'currency' => ["Unable to convert {$from} to GBP for agent commission."],
            ]);
        }

        return round((float) $converted, 2);
    }

    /**
     * Recompute agent wallet balances from commission rows (GBP).
     * Only bookings with status paid/completed count toward earned & available.
     *
     * @return array{earned: float, available: float}
     */
    public function recalculateAgentWallet(Agent $agent): array
    {
        $commissions = ReferralCommission::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->get(['id', 'booking_type', 'booking_id', 'commission_amount', 'currency', 'paid_at', 'status']);

        $earned = 0.0;
        $payableStatuses = [BookingStatus::PAID, BookingStatus::COMPLETED];

        foreach ($commissions as $commission) {
            $gbp = $this->toGbp((float) $commission->commission_amount, $commission->currency);

            // Normalize stored commission to GBP if needed.
            if (strtoupper((string) $commission->currency) !== 'GBP') {
                $commission->forceFill([
                    'commission_amount' => $gbp,
                    'currency' => 'GBP',
                ])->save();
            }

            $bookingStatus = $this->resolveCommissionBookingStatus($commission);
            if (! $bookingStatus || ! in_array($bookingStatus, $payableStatuses, true)) {
                continue;
            }

            $earned += $gbp;
        }

        $payoutPaid = (float) \App\Models\PayoutRequest::query()
            ->where('agent_id', $agent->id)
            ->where('referrer_type', 'agent')
            ->where('status', 'paid')
            ->sum('amount');

        $payoutPending = (float) \App\Models\PayoutRequest::query()
            ->where('agent_id', $agent->id)
            ->where('referrer_type', 'agent')
            ->whereIn('status', ['pending', 'approved'])
            ->sum('amount');

        // available = earned − pending payouts − paid payouts
        $earned = round($earned, 2);
        $available = max(0, round($earned - $payoutPending - $payoutPaid, 2));

        $agent->forceFill([
            'total_commission_earned' => $earned,
            'commission_balance' => $available,
        ])->save();

        return [
            'earned' => $earned,
            'available' => $available,
            'payouts_pending' => round($payoutPending, 2),
            'payouts_paid' => round($payoutPaid, 2),
        ];
    }

    /**
     * Normalize route/API booking type aliases to the commission ledger type.
     * Counsellor UI often sends "language" / "online"; ledger uses "language_course" / "online_course".
     */
    public function normalizeBookingType(string $bookingType): string
    {
        $type = strtolower(trim($bookingType));

        return match ($type) {
            'language', 'language_course', 'language_courses' => 'language_course',
            'online', 'online_course', 'online_courses' => 'online_course',
            default => $type,
        };
    }

    private function appliesToKeyForBookingType(string $bookingType): string
    {
        return $this->normalizeBookingType($bookingType) === 'online_course'
            ? 'online_courses'
            : 'language_courses';
    }

    /**
     * Create a missing agent commission row for a booking (staff/counsellor/quotation paths).
     * Safe to call repeatedly — no-ops when a commission already exists or no agent link.
     */
    public function ensureAgentCommissionForBooking(object $booking, string $bookingType): void
    {
        $normalizedType = $this->normalizeBookingType($bookingType);

        if (ReferralCommission::query()
            ->where('booking_type', $normalizedType)
            ->where('booking_id', $booking->id)
            ->exists()) {
            return;
        }

        $user = User::query()->find($booking->user_id ?? null);
        if (! $user) {
            return;
        }

        $commissionable = $this->resolveCommissionableBookingTotal($booking, $normalizedType);
        if ($commissionable <= 0) {
            return;
        }

        $appliesTo = $this->appliesToKeyForBookingType($normalizedType);
        $subtotal = (float) ($booking->total_amount ?? $commissionable);

        $referral = $this->resolveBookingReferral(
            $user,
            $subtotal,
            $appliesTo,
            null,
            $commissionable,
        );

        if (($referral['commission_amount'] ?? 0) <= 0) {
            $referral = $this->resolveManagedAgentCommission(
                $user,
                isset($booking->booked_by_agent_id) ? (int) $booking->booked_by_agent_id : null,
                $commissionable,
                $appliesTo,
            );
        }

        if (($referral['commission_amount'] ?? 0) <= 0) {
            $attrAgentId = ReferralAttribution::query()
                ->where('referred_user_id', $user->id)
                ->where('referrer_type', 'agent')
                ->value('referrer_agent_id');

            if ($attrAgentId) {
                $referral = $this->resolveManagedAgentCommission(
                    $user,
                    (int) $attrAgentId,
                    $commissionable,
                    $appliesTo,
                );
            }
        }

        if (($referral['commission_amount'] ?? 0) <= 0) {
            return;
        }

        // Staff bookings keep quoted price; do not retro-apply referral discount.
        $referral['discount_amount'] = 0.0;

        if (method_exists($booking, 'forceFill')) {
            $booking->forceFill([
                'referral_code' => $referral['referral_code'] ?? $booking->referral_code,
                'referrer_type' => $referral['referrer_type'],
                'referrer_user_id' => $referral['referrer_user_id'],
                'referrer_agent_id' => $referral['referrer_agent_id'],
                'referral_commission_amount' => $referral['commission_amount'],
            ])->save();
        }

        $this->recordBookingCommission($booking->fresh(), $normalizedType, $referral, $user);
    }

    /**
     * Sync agent wallet after a related booking status change.
     */
    public function syncAgentWalletForBooking(string $bookingType, int $bookingId): void
    {
        $normalizedType = $this->normalizeBookingType($bookingType);

        $agentId = ReferralCommission::query()
            ->where('referrer_type', 'agent')
            ->where('booking_type', $normalizedType)
            ->where('booking_id', $bookingId)
            ->value('referrer_agent_id');

        // Fallback: older events may have stored "language"/"online" as booking_type.
        if (! $agentId && $normalizedType !== $bookingType) {
            $agentId = ReferralCommission::query()
                ->where('referrer_type', 'agent')
                ->where('booking_type', $bookingType)
                ->where('booking_id', $bookingId)
                ->value('referrer_agent_id');
        }

        if (! $agentId) {
            $booking = $normalizedType === 'online_course'
                ? OnlineCourseBooking::query()->find($bookingId)
                : LanguageCourseBooking::query()->find($bookingId);

            if ($booking) {
                $agentId = $booking->referrer_agent_id
                    ?: $booking->booked_by_agent_id
                    ?: null;
            }
        }

        if (! $agentId) {
            return;
        }

        $agent = Agent::query()->find($agentId);
        if ($agent) {
            $this->recalculateAgentWallet($agent);
        }
    }

    public function updateAgentReferralCode(Agent $agent, string $code): Agent
    {
        $normalized = Str::upper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');

        if (strlen($normalized) < 4 || strlen($normalized) > 20) {
            throw ValidationException::withMessages([
                'referral_code' => ['Referral code must be 4-20 alphanumeric characters.'],
            ]);
        }

        if (! $this->isCodeAvailable($normalized, $agent->id, null)) {
            throw ValidationException::withMessages([
                'referral_code' => ['This referral code is already taken.'],
            ]);
        }

        $agent->update([
            'referral_code' => $normalized,
            'is_code_custom' => true,
        ]);

        return $agent->fresh();
    }

    public function hasJoinedStudentReferralProgram(User $user): bool
    {
        return $user->referral_joined_at !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function joinStudentReferralProgram(User $user): array
    {
        $settings = $this->settingsFor('student');

        if (! $settings->is_active) {
            throw ValidationException::withMessages([
                'referral' => ['The referral program is temporarily unavailable.'],
            ]);
        }

        if (! $this->hasJoinedStudentReferralProgram($user)) {
            $user->forceFill(['referral_joined_at' => now()])->save();
        }

        $this->ensureStudentReferralCode($user->fresh());

        return $this->studentReferralStats($user->fresh());
    }

    public function studentReferralStats(User $user): array
    {
        $settings = $this->settingsFor('student');
        $joined = $this->hasJoinedStudentReferralProgram($user);

        if (! $joined) {
            return [
                'joined' => false,
                'referral_code' => null,
                'referral_link' => null,
                'discount_percent' => (float) $settings->discount_value,
                'commission_percent' => (float) $settings->commission_value,
                'program_active' => (bool) $settings->is_active,
                'attribution_window_days' => (int) ($settings->attribution_window_days ?? 0),
                'cookie_ttl_days' => (int) ($settings->cookie_ttl_days ?? 30),
                'total_clicks' => 0,
                'signups' => 0,
                'qualified' => 0,
                'bookings' => 0,
                'conversion' => null,
                'reward_balance_sar' => 0,
                'reward_total_sar' => 0,
            ];
        }

        $code = $this->ensureStudentReferralCode($user);
        $settings = $this->settingsFor('student');

        $signups = ReferralAttribution::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->count();

        $clicks = ReferralClick::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->count();

        $conversion = $clicks > 0 ? round(($signups / $clicks) * 100, 1) : null;

        $qualified = ReferralAttribution::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->where('status', 'qualified')
            ->count();

        $commissionCount = ReferralCommission::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->count();

        return [
            'joined' => true,
            'referral_code' => $code,
            'referral_link' => $this->referralLinkForCode($code),
            'discount_percent' => (float) $settings->discount_value,
            'commission_percent' => (float) $settings->commission_value,
            'program_active' => (bool) $settings->is_active,
            'attribution_window_days' => (int) ($settings->attribution_window_days ?? 0),
            'cookie_ttl_days' => (int) ($settings->cookie_ttl_days ?? 30),
            'total_clicks' => $clicks,
            'signups' => $signups,
            'qualified' => $qualified,
            'bookings' => $commissionCount,
            'conversion' => $conversion,
            'reward_balance_sar' => (float) ($user->referral_commission_balance ?? 0),
            'reward_total_sar' => (float) ($user->referral_commission_total ?? 0),
        ];
    }

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function paginateStudentReferralAttributions(User $user, int $page = 1, int $perPage = 10): array
    {
        $paginator = ReferralAttribution::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->with('referredUser:id,name,email,created_at')
            ->latest('id')
            ->paginate($perPage, ['*'], 'page', max(1, $page));

        $commissionTotals = ReferralCommission::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->selectRaw('referred_user_id, SUM(commission_amount) as total')
            ->groupBy('referred_user_id')
            ->pluck('total', 'referred_user_id');

        return [
            'data' => $paginator->getCollection()->map(function (ReferralAttribution $attribution) use ($commissionTotals) {
                $referred = $attribution->referredUser;

                return [
                    'id' => $attribution->id,
                    'name' => $referred?->name,
                    'email_masked' => $this->maskEmail($referred?->email),
                    'status' => $attribution->status,
                    'joined_at' => optional($attribution->created_at)->toIso8601String(),
                    'qualified_at' => optional($attribution->qualified_at)->toIso8601String(),
                    'commission_earned' => (float) ($commissionTotals[$attribution->referred_user_id] ?? 0),
                ];
            })->values()->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ];
    }

    /**
     * @return array{data: array<int, array<string, mixed>>, meta: array<string, mixed>}
     */
    public function paginateStudentReferralCommissions(User $user, int $page = 1, int $perPage = 10): array
    {
        $paginator = ReferralCommission::query()
            ->where('referrer_type', 'student')
            ->where('referrer_user_id', $user->id)
            ->with('referredUser:id,name')
            ->latest('id')
            ->paginate($perPage, ['*'], 'page', max(1, $page));

        return [
            'data' => $paginator->getCollection()->map(function (ReferralCommission $commission) {
                return [
                    'id' => $commission->id,
                    'referred_name' => $commission->referredUser?->name,
                    'booking_reference' => $commission->booking_reference,
                    'booking_type' => $commission->booking_type,
                    'booking_total' => (float) $commission->booking_total,
                    'discount_given' => (float) $commission->discount_given,
                    'commission_percent' => (float) $commission->commission_percent,
                    'commission_amount' => (float) $commission->commission_amount,
                    'currency' => $commission->currency,
                    'status' => $commission->status,
                    'created_at' => optional($commission->created_at)->toIso8601String(),
                ];
            })->values()->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ];
    }

    private function maskEmail(?string $email): ?string
    {
        if (! filled($email) || ! str_contains($email, '@')) {
            return null;
        }

        [$local, $domain] = explode('@', $email, 2);
        $local = trim($local);
        if ($local === '') {
            return null;
        }

        $visible = mb_substr($local, 0, 1);

        return $visible . '***@' . $domain;
    }

    public function agentReferralStats(Agent $agent): array
    {
        $global = $this->settingsFor('agent');
        $discount = $agent->referral_discount > 0 ? (float) $agent->referral_discount : (float) $global->discount_value;
        $commission = $agent->commission_percent > 0 ? (float) $agent->commission_percent : (float) $global->commission_value;

        $signups = ReferralAttribution::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->count();

        $clicks = ReferralClick::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->count();

        $conversion = $clicks > 0 ? round(($signups / $clicks) * 100, 1) : null;

        return [
            'referral_code' => $agent->referral_code,
            'referral_slug' => $agent->referral_slug,
            'referral_link' => $this->referralLinkForCode($agent->referral_code),
            'is_code_custom' => (bool) $agent->is_code_custom,
            'commission_percent' => $commission,
            'referral_discount' => $discount,
            'signups' => $signups,
            'total_clicks' => $clicks,
            'conversion' => $conversion,
            'reward_balance' => (float) ($agent->commission_balance ?? 0),
            'reward_total' => (float) ($agent->total_commission_earned ?? 0),
        ];
    }

    private function settingsFor(string $scope): ReferralProgramSetting
    {
        return ReferralProgramSetting::query()->firstOrCreate(
            ['scope' => $scope],
            [
                'discount_type' => 'percent',
                'discount_value' => 5,
                'commission_type' => 'percent',
                'commission_value' => $scope === 'agent' ? 5 : 3,
                'applies_to' => ['language_courses', 'online_courses'],
            ]
        );
    }
}
