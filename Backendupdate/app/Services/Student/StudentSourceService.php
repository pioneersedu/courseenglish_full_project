<?php

namespace App\Services\Student;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\ReferralAttribution;
use App\Models\StudentSource;
use App\Models\StudentSourceHistory;
use App\Models\User;
use App\Models\UserProfile;
use App\Support\StudentSourceType;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class StudentSourceService
{
    public function findByCode(string $code): ?StudentSource
    {
        return StudentSource::query()
            ->where('code', $code)
            ->where('is_active', true)
            ->first();
    }

    public function findById(int $id): ?StudentSource
    {
        return StudentSource::query()
            ->where('id', $id)
            ->where('is_active', true)
            ->first();
    }

    /** @return Collection<int, StudentSource> */
    public function sourcesByCategory(string $category): Collection
    {
        $this->ensureDefaultsSeeded();

        return StudentSource::query()
            ->where('is_active', true)
            ->where('category', $category)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
    }

    /** @return Collection<int, StudentSource> */
    public function partnerSourcesForFilter(): Collection
    {
        return $this->sourcesByCategory(StudentSource::CATEGORY_PARTNER);
    }

    /** @return Collection<int, StudentSource> */
    public function selectableSources(): Collection
    {
        $this->ensureDefaultsSeeded();

        return StudentSource::query()
            ->where('is_active', true)
            ->where('is_selectable', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
    }

    public function ensureDefaultsSeeded(): void
    {
        if (! StudentSource::query()->exists()) {
            (new \Database\Seeders\StudentSourceSeeder())->run();
        }
    }

    /**
     * Canonical assign: writes users.student_source_id + users.source_type
     * and mirrors to user_profiles for backwards compatibility.
     *
     * @param  array<string, mixed>  $meta
     */
    public function assignToUser(
        User $student,
        StudentSource $source,
        ?User $setBy = null,
        array $meta = [],
        ?string $reason = null,
        string $sourceType = StudentSourceType::AUTO,
    ): UserProfile {
        if (! StudentSourceType::isValid($sourceType)) {
            $sourceType = StudentSourceType::AUTO;
        }

        return DB::transaction(function () use ($student, $source, $setBy, $meta, $reason, $sourceType) {
            $oldSourceId = $student->student_source_id ?? $student->profile?->student_source_id;

            $student->forceFill([
                'student_source_id' => $source->id,
                'source_type' => $sourceType,
            ])->save();

            $profile = UserProfile::query()->firstOrNew(['user_id' => $student->id]);
            $profile->fill([
                'student_source_id' => $source->id,
                'student_source_set_at' => now(),
                'student_source_set_by' => $setBy?->id,
                'student_source_meta' => array_merge((array) ($profile->student_source_meta ?? []), $meta, [
                    'source_type' => $sourceType,
                ]),
            ]);
            $profile->save();

            if ((int) $oldSourceId !== (int) $source->id) {
                StudentSourceHistory::query()->create([
                    'user_id' => $student->id,
                    'old_student_source_id' => $oldSourceId,
                    'new_student_source_id' => $source->id,
                    'changed_by' => $setBy?->id,
                    'reason' => $reason,
                    'meta' => array_merge($meta, ['source_type' => $sourceType]) ?: null,
                ]);
            }

            return $profile->fresh('studentSource');
        });
    }

    public function assignForCounsellorCreate(User $student, int $studentSourceId, User $counsellor): UserProfile
    {
        $source = $this->findById($studentSourceId);

        if (! $source || ! $source->is_selectable) {
            $source = $this->findByCode(StudentSource::CODE_COUNSELLOR_CREATED)
                ?? throw new \InvalidArgumentException('Default counsellor student source is missing.');
        }

        return $this->assignToUser($student, $source, $counsellor, [
            'channel' => 'counsellor_create',
            'counsellor_id' => $counsellor->id,
        ], 'counsellor_create', StudentSourceType::MANUAL);
    }

    public function assignForAgentCreate(User $student, ?User $agentUser = null): UserProfile
    {
        $source = $this->findByCode(StudentSource::CODE_PLATFORM_AGENTS)
            ?? throw new \InvalidArgumentException('Agent student source is missing.');

        return $this->assignToUser($student, $source, $agentUser, [
            'channel' => 'agent_create',
            'agent_user_id' => $agentUser?->id,
            'agent_id' => $agentUser
                ? Agent::query()->where('user_id', $agentUser->id)->value('id')
                : null,
        ], 'agent_create', StudentSourceType::MANUAL);
    }

    public function assignForSignup(User $student, ?string $referralCode = null): UserProfile
    {
        $source = $this->resolveSignupSource($student, $referralCode);

        return $this->assignToUser($student, $source, null, [
            'channel' => 'signup',
            'referral_code' => $referralCode,
        ], 'signup', StudentSourceType::AUTO);
    }

    /**
     * Ensure a student has a source after guest checkout / late attribution.
     * Does not overwrite an existing users.student_source_id.
     */
    public function ensureAssignedForSignup(User $student, ?string $referralCode = null): UserProfile
    {
        $student->refresh();

        if ($student->student_source_id) {
            $profile = UserProfile::query()->firstOrCreate(['user_id' => $student->id]);
            if (! $profile->student_source_id) {
                $profile->fill([
                    'student_source_id' => $student->student_source_id,
                    'student_source_set_at' => now(),
                    'student_source_meta' => array_merge((array) ($profile->student_source_meta ?? []), [
                        'channel' => 'signup_sync',
                        'source_type' => $student->source_type ?? StudentSourceType::AUTO,
                    ]),
                ])->save();
            }

            return $profile->fresh('studentSource');
        }

        return $this->assignForSignup($student, $referralCode);
    }

    public function resolveSignupSource(User $student, ?string $referralCode = null): StudentSource
    {
        $attribution = ReferralAttribution::query()
            ->where('referred_user_id', $student->id)
            ->first();

        if ($attribution) {
            if ($attribution->referrer_type === 'agent') {
                return $this->findByCode(StudentSource::CODE_PLATFORM_AGENTS)
                    ?? $this->defaultOrganicSource();
            }

            return $this->findByCode(StudentSource::CODE_PLATFORM_STUDENTS)
                ?? $this->defaultOrganicSource();
        }

        if ($student->referred_by_agent_id) {
            return $this->findByCode(StudentSource::CODE_PLATFORM_AGENTS)
                ?? $this->defaultOrganicSource();
        }

        if (filled($referralCode)) {
            return $this->findByCode(StudentSource::CODE_PLATFORM_STUDENTS)
                ?? $this->defaultOrganicSource();
        }

        return $this->defaultOrganicSource();
    }

    public function defaultOrganicSource(): StudentSource
    {
        return $this->findByCode(StudentSource::CODE_PLATFORM)
            ?? $this->findByCode(StudentSource::CODE_ONLINE)
            ?? throw new \InvalidArgumentException('Organic student source is missing.');
    }

    /** @return list<string> */
    public static function agentDisplayResolvableCodes(): array
    {
        return [
            StudentSource::CODE_PLATFORM_AGENTS,
        ];
    }

    public function shouldResolveAgentDisplayName(?StudentSource $source): bool
    {
        if (! $source) {
            return false;
        }

        return in_array($source->code, self::agentDisplayResolvableCodes(), true);
    }

    public function resolveAgentForStudent(User $student): ?Agent
    {
        $student->loadMissing(['profile']);

        if ($student->referred_by_agent_id) {
            return Agent::query()->with('user')->find($student->referred_by_agent_id);
        }

        $attribution = ReferralAttribution::query()
            ->where('referred_user_id', $student->id)
            ->where('referrer_type', 'agent')
            ->first();

        if ($attribution?->referrer_agent_id) {
            return Agent::query()->with('user')->find($attribution->referrer_agent_id);
        }

        $agentStudent = AgentStudent::query()
            ->where('student_user_id', $student->id)
            ->orderByDesc('id')
            ->first();

        if ($agentStudent) {
            return Agent::query()->with('user')->find($agentStudent->agent_id);
        }

        $meta = (array) ($student->profile?->student_source_meta ?? []);
        $agentId = $meta['agent_id'] ?? null;
        if ($agentId) {
            return Agent::query()->with('user')->find((int) $agentId);
        }

        $agentUserId = $meta['agent_user_id'] ?? null;
        if ($agentUserId) {
            return Agent::query()->with('user')->where('user_id', (int) $agentUserId)->first();
        }

        return null;
    }

    public function agentDisplayName(?Agent $agent, ?string $locale = 'en'): ?string
    {
        if (! $agent) {
            return null;
        }

        $agent->loadMissing('user');

        if (filled($agent->company_name)) {
            return $agent->company_name;
        }

        return $agent->user?->name;
    }

    /** @return array<string, mixed>|null */
    public function mapSourcePayloadForUser(
        ?StudentSource $source,
        ?User $student = null,
        ?string $locale = 'en',
        ?Agent $contextAgent = null,
    ): ?array {
        if (! $source && $student) {
            $source = $student->resolveStudentSource();
        }

        $payload = $this->mapSourcePayload($source, $locale);

        if (! $payload) {
            return null;
        }

        if ($student) {
            $payload['source_type'] = $student->source_type;
            $payload['source_type_label'] = StudentSourceType::label($student->source_type);
        }

        if (! $this->shouldResolveAgentDisplayName($source)) {
            return $payload;
        }

        $agent = $contextAgent ?? ($student ? $this->resolveAgentForStudent($student) : null);
        $displayName = $this->agentDisplayName($agent, $locale);

        if (! $displayName) {
            return $payload;
        }

        $payload['name'] = $displayName;
        $payload['name_ar'] = $displayName;
        $payload['agent_id'] = $agent->id;
        $payload['catalog_name'] = $source->displayName($locale);

        return $payload;
    }

    /** @return array<string, mixed>|null */
    public function mapSourcePayload(?StudentSource $source, ?string $locale = 'en'): ?array
    {
        if (! $source) {
            return null;
        }

        return [
            'id' => $source->id,
            'code' => $source->code,
            'name' => $source->displayName($locale),
            'name_en' => $source->name,
            'name_ar' => $source->name_ar,
            'commission_percent' => (float) $source->commission_percent,
            'category' => $source->category,
        ];
    }
}
