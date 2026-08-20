<?php

namespace App\Support;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\ReferralAttribution;
use App\Models\StudentSource;
use App\Models\User;
use App\Services\Student\StudentSourceService;

class AgentStudentPresenter
{
    public function __construct(
        private readonly StudentSourceService $studentSourceService,
    ) {
    }

    /** @return array<string, mixed> */
    public function map(AgentStudent $record, Agent $agent, ?string $locale = 'en'): array
    {
        $record->loadMissing(['studentUser.studentSource', 'studentUser.profile.nationalityCountry', 'studentUser.profile.studentSource']);

        $user = $record->studentUser;
        $profileBirthDate = $user?->profile?->date_of_birth;
        $recordBirthDate = $record->birth_date;
        $birthDate = $profileBirthDate ?? $recordBirthDate;
        $nationality = $user?->profile?->nationalityCountry?->name ?? $record->country;

        $bookingsCount = 0;
        if ($user) {
            $bookingsCount = app(\App\Services\Agent\AgentBookingQueryService::class)
                ->countBookingsForUser($agent, (int) $user->id);
        }

        return [
            'id' => $record->id,
            'kind' => 'managed',
            'student_user_id' => $record->student_user_id,
            'name' => $record->name,
            'email' => $record->email,
            'phone' => $record->phone,
            'country' => $nationality,
            'birth_date' => $birthDate instanceof \DateTimeInterface
                ? $birthDate->format('Y-m-d')
                : ($birthDate ? (string) $birthDate : null),
            'acc_age' => $this->mapAccAge($birthDate),
            'student_source' => $this->studentSourceService->mapSourcePayloadForUser(
                $user?->resolveStudentSource(),
                $user,
                $locale,
                $agent,
            ),
            'onboarded_at' => optional($record->onboarded_at)->format('Y-m-d'),
            'referred_at' => null,
            'bookings_count' => $bookingsCount,
            'can_view_pii' => true,
            'can_add_booking' => true,
        ];
    }

    /** @return array<string, mixed> */
    public function mapReferralUser(User $studentUser, Agent $agent, ?string $locale = 'en'): array
    {
        $studentUser->loadMissing(['studentSource', 'profile.studentSource', 'profile.nationalityCountry']);

        $attribution = ReferralAttribution::query()
            ->where('referred_user_id', $studentUser->id)
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->first();

        $bookingsCount = app(\App\Services\Agent\AgentBookingQueryService::class)
            ->countBookingsForUser($agent, (int) $studentUser->id);

        $source = $studentUser->resolveStudentSource()
            ?? $this->studentSourceService->findByCode(StudentSource::CODE_PLATFORM_AGENTS);

        $birthDate = $studentUser->profile?->date_of_birth;
        $nationality = $studentUser->profile?->nationalityCountry?->name
            ?? $studentUser->country
            ?? null;

        return [
            'id' => $studentUser->id,
            'kind' => 'referral',
            'student_user_id' => $studentUser->id,
            'name' => $studentUser->name,
            'email' => null,
            'phone' => null,
            'country' => $nationality,
            'birth_date' => $birthDate instanceof \DateTimeInterface
                ? $birthDate->format('Y-m-d')
                : ($birthDate ? (string) $birthDate : null),
            'acc_age' => $this->mapAccAge($birthDate),
            'student_source' => $this->studentSourceService->mapSourcePayloadForUser(
                $source,
                $studentUser,
                $locale,
                $agent,
            ),
            'onboarded_at' => optional($studentUser->email_verified_at)->format('Y-m-d'),
            'referred_at' => optional($attribution?->created_at ?? $studentUser->referred_at)->toIso8601String(),
            'bookings_count' => $bookingsCount,
            'can_view_pii' => false,
            'can_add_booking' => false,
        ];
    }

    public function findOwnedRecord(Agent $agent, int $agentStudentId): ?AgentStudent
    {
        return AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->where('id', $agentStudentId)
            ->first();
    }

    public function findOwnedByStudentUserId(Agent $agent, int $studentUserId): ?AgentStudent
    {
        return AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->where('student_user_id', $studentUserId)
            ->first();
    }

    private function mapAccAge(mixed $birthDate): ?int
    {
        if ($birthDate === null || $birthDate === '') {
            return null;
        }

        try {
            $dob = $birthDate instanceof \DateTimeInterface
                ? $birthDate
                : new \DateTimeImmutable((string) $birthDate);
        } catch (\Throwable) {
            return null;
        }

        $age = $dob->diff(now())->y;

        if ($age >= 18) {
            return 18;
        }

        if ($age >= 17) {
            return 17;
        }

        return 16;
    }
}
