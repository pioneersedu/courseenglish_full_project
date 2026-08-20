<?php

namespace App\Services\Agent;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\ReferralAttribution;
use App\Models\ReferralCommission;
use App\Support\BookingStatus;
use App\Support\CurrencyConverter;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator as Paginator;
use Illuminate\Support\Collection;

class AgentBookingQueryService
{
    public function __construct(
        private readonly CurrencyConverter $currencyConverter,
    ) {
    }

    public function paginate(Request $request, Agent $agent): LengthAwarePaginator
    {
        $type = $request->query('type', 'all');
        $status = $request->query('status');
        $search = trim((string) $request->query('search', ''));
        $page = max(1, (int) $request->query('page', 1));
        $perPage = 25;

        $language = collect();
        $online = collect();

        if ($type === 'all' || $type === 'language') {
            $language = $this->languageQuery($agent, $status, $search)
                ->latest('id')
                ->limit(500)
                ->get()
                ->map(fn (LanguageCourseBooking $booking) => $this->mapRow(
                    $booking,
                    'language_course',
                    $this->accessModeForBooking($booking, $agent),
                    $agent,
                ));
        }

        if ($type === 'all' || $type === 'online') {
            $online = $this->onlineQuery($agent, $status, $search)
                ->latest('id')
                ->limit(500)
                ->get()
                ->map(fn (OnlineCourseBooking $booking) => $this->mapRow(
                    $booking,
                    'online_course',
                    $this->accessModeForBooking($booking, $agent),
                    $agent,
                ));
        }

        $merged = $language->concat($online)->sortByDesc('created_at')->values();
        $total = $merged->count();
        $items = $merged->slice(($page - 1) * $perPage, $perPage)->values();

        return new Paginator(
            $items,
            $total,
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()],
        );
    }

    public function agentCanAccess(LanguageCourseBooking|OnlineCourseBooking $booking, Agent $agent): bool
    {
        return $this->accessModeForBooking($booking, $agent) !== null;
    }

    /** full = managed/agent-booked; summary = referral-linked only */
    public function accessModeForBooking(LanguageCourseBooking|OnlineCourseBooking $booking, Agent $agent): ?string
    {
        if ((int) $booking->booked_by_agent_id === (int) $agent->id) {
            return 'full';
        }

        $userId = (int) ($booking->user_id ?? 0);
        if ($userId <= 0) {
            return null;
        }

        if ($this->isManagedStudentUser($agent, $userId)) {
            return 'full';
        }

        if ($this->isReferralStudentUser($agent, $userId)) {
            return 'summary';
        }

        return null;
    }

    /** @return Collection<int, array<string, mixed>> */
    public function bookingsForUser(Agent $agent, int $studentUserId, bool $summaryOnly = false): Collection
    {
        $language = LanguageCourseBooking::query()
            ->where('user_id', $studentUserId)
            ->with(['school', 'course.branch.city'])
            ->latest('id')
            ->limit(50)
            ->get()
            ->filter(fn (LanguageCourseBooking $booking) => $this->agentCanAccess($booking, $agent))
            ->map(fn (LanguageCourseBooking $booking) => $this->mapRow(
                $booking,
                'language_course',
                $summaryOnly ? 'summary' : $this->accessModeForBooking($booking, $agent),
                $agent,
            ));

        $online = OnlineCourseBooking::query()
            ->where('user_id', $studentUserId)
            ->with(['school'])
            ->latest('id')
            ->limit(50)
            ->get()
            ->filter(fn (OnlineCourseBooking $booking) => $this->agentCanAccess($booking, $agent))
            ->map(fn (OnlineCourseBooking $booking) => $this->mapRow(
                $booking,
                'online_course',
                $summaryOnly ? 'summary' : $this->accessModeForBooking($booking, $agent),
                $agent,
            ));

        return $language->concat($online)->sortByDesc('created_at')->values();
    }

    /** @return Collection<int, array<string, mixed>> */
    public function bookingsForStudent(Agent $agent, AgentStudent $student): Collection
    {
        if (! $student->student_user_id) {
            return collect();
        }

        return $this->bookingsForUser($agent, (int) $student->student_user_id, false);
    }

    public function countBookingsForUser(Agent $agent, int $studentUserId): int
    {
        $language = LanguageCourseBooking::query()
            ->where('user_id', $studentUserId)
            ->get()
            ->filter(fn (LanguageCourseBooking $booking) => $this->agentCanAccess($booking, $agent))
            ->count();

        $online = OnlineCourseBooking::query()
            ->where('user_id', $studentUserId)
            ->get()
            ->filter(fn (OnlineCourseBooking $booking) => $this->agentCanAccess($booking, $agent))
            ->count();

        return $language + $online;
    }

    /**
     * @return array{
     *   students_paid_total: float,
     *   students_unpaid_total: float,
     *   students_paid_by_currency: array<string, float>,
     *   students_unpaid_by_currency: array<string, float>
     * }
     */
    public function bookingTotalsForAgent(Agent $agent): array
    {
        $paidStatuses = [BookingStatus::PAID, BookingStatus::COMPLETED];
        $language = $this->languageQuery($agent)->get();
        $online = $this->onlineQuery($agent)->get();

        $paidGbp = 0.0;
        $unpaidGbp = 0.0;
        $paidByCurrency = [];
        $unpaidByCurrency = [];

        foreach ($language->concat($online) as $booking) {
            $amount = (float) $booking->total_amount;
            $currency = strtoupper((string) ($booking->display_currency ?: 'GBP'));
            $gbp = $this->toGbp($amount, $currency);

            if (in_array((string) $booking->status, $paidStatuses, true)) {
                $paidGbp += $gbp;
                $paidByCurrency[$currency] = round(($paidByCurrency[$currency] ?? 0) + $amount, 2);
            } elseif (! in_array((string) $booking->status, [BookingStatus::CANCELLED, BookingStatus::REJECTED], true)) {
                $unpaidGbp += $gbp;
                $unpaidByCurrency[$currency] = round(($unpaidByCurrency[$currency] ?? 0) + $amount, 2);
            }
        }

        ksort($paidByCurrency);
        ksort($unpaidByCurrency);

        return [
            'students_paid_total' => round($paidGbp, 2),
            'students_unpaid_total' => round($unpaidGbp, 2),
            'students_paid_by_currency' => $paidByCurrency,
            'students_unpaid_by_currency' => $unpaidByCurrency,
        ];
    }

    private function toGbp(float $amount, string $fromCurrency): float
    {
        $from = strtoupper(trim($fromCurrency ?: 'GBP'));
        if ($from === '' || $from === 'GBP') {
            return round($amount, 2);
        }

        $converted = $this->currencyConverter->convert($amount, $from, 'GBP', false);

        return round((float) ($converted ?? $amount), 2);
    }

    private function languageQuery(Agent $agent, ?string $status = null, string $search = '')
    {
        $userIds = $this->linkedStudentUserIds($agent);

        return LanguageCourseBooking::query()
            ->with(['school', 'course.branch.city'])
            ->where(function ($q) use ($agent, $userIds) {
                $q->where('booked_by_agent_id', $agent->id);
                if ($userIds->isNotEmpty()) {
                    $q->orWhereIn('user_id', $userIds->all());
                }
            })
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when(! $status, fn ($q) => $q->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS))
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('reference_no', 'like', "%{$search}%")
                        ->orWhere('contact_email', 'like', "%{$search}%")
                        ->orWhere('contact_name', 'like', "%{$search}%");
                });
            });
    }

    private function onlineQuery(Agent $agent, ?string $status = null, string $search = '')
    {
        $userIds = $this->linkedStudentUserIds($agent);

        return OnlineCourseBooking::query()
            ->with(['school'])
            ->where(function ($q) use ($agent, $userIds) {
                $q->where('booked_by_agent_id', $agent->id);
                if ($userIds->isNotEmpty()) {
                    $q->orWhereIn('user_id', $userIds->all());
                }
            })
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when(! $status, fn ($q) => $q->whereNotIn('status', BookingStatus::HIDDEN_FROM_PORTALS))
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('reference_no', 'like', "%{$search}%")
                        ->orWhere('contact_email', 'like', "%{$search}%")
                        ->orWhere('contact_name', 'like', "%{$search}%");
                });
            });
    }

    /** @return Collection<int, int> */
    private function linkedStudentUserIds(Agent $agent): Collection
    {
        $managed = AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->whereNotNull('student_user_id')
            ->pluck('student_user_id');

        $referred = ReferralAttribution::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->pluck('referred_user_id');

        return $managed->concat($referred)->filter()->unique()->values();
    }

    private function isManagedStudentUser(Agent $agent, int $studentUserId): bool
    {
        return AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->where('student_user_id', $studentUserId)
            ->exists();
    }

    private function isReferralStudentUser(Agent $agent, int $studentUserId): bool
    {
        return ReferralAttribution::query()
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->where('referred_user_id', $studentUserId)
            ->exists();
    }

    /** @return array<string, mixed> */
    private function mapRow(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        ?string $accessMode = 'full',
        ?Agent $agent = null,
    ): array {
        $summary = $accessMode === 'summary';
        $tuitionTotal = $this->resolveTuitionTotal($booking, $type);
        $cityName = null;

        if ($booking instanceof LanguageCourseBooking) {
            $city = $booking->course?->branch?->city;
            $cityName = $city?->name ?? $city?->ar_name;
        }

        $commission = null;
        if ($agent) {
            $commission = ReferralCommission::query()
                ->where('referrer_type', 'agent')
                ->where('referrer_agent_id', $agent->id)
                ->where('booking_type', $type)
                ->where('booking_id', $booking->id)
                ->first();
        }

        return [
            'id' => $booking->id,
            'type' => $type,
            'reference_no' => $booking->reference_no,
            'status' => $booking->status,
            'status_label' => BookingStatus::label($booking->status),
            'contact_name' => $summary ? null : $booking->contact_name,
            'contact_email' => $summary ? null : $booking->contact_email,
            'total_amount' => (float) $booking->total_amount,
            'tuition_total' => $tuitionTotal,
            'display_currency' => $booking->display_currency ?: $booking->base_currency,
            'school_name' => $booking->school?->name_en ?? $booking->school?->name,
            'city_name' => $cityName,
            'commission_amount' => $commission ? (float) $commission->commission_amount : null,
            'commission_currency' => $commission?->currency,
            'commission_id' => $commission?->id,
            'created_at' => $booking->created_at?->toIso8601String(),
            'access_mode' => $accessMode ?? 'full',
            'can_download_pdf' => ! $summary,
            'student_pdf_en' => $summary ? null : "/agent/bookings/{$type}/{$booking->id}/pdf/student?lang=en",
            'student_pdf_ar' => $summary ? null : "/agent/bookings/{$type}/{$booking->id}/pdf/student?lang=ar",
        ];
    }

    private function resolveTuitionTotal(LanguageCourseBooking|OnlineCourseBooking $booking, string $type): float
    {
        if ($type === 'language_course') {
            $courseTotal = (float) ($booking->course_total ?? 0);
            $courseDiscount = (float) ($booking->course_discount_amount ?? 0);
            if ($courseTotal > 0) {
                return round(max(0, $courseTotal - $courseDiscount), 2);
            }
        }

        if ($type === 'online_course') {
            $courseFee = (float) ($booking->course_fee ?? 0);
            if ($courseFee > 0) {
                return round($courseFee, 2);
            }
        }

        return round((float) ($booking->total_amount ?? 0), 2);
    }
}
