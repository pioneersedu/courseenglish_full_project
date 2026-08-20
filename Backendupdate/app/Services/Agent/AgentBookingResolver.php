<?php

namespace App\Services\Agent;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\ReferralAttribution;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class AgentBookingResolver
{
    /**
     * @return array{0: User, 1: int, 2: int}
     */
    public function resolveStudentForAgentBooking(
        User $agentUser,
        ?int $agentStudentId = null,
        ?int $studentUserId = null,
    ): array {
        if ($agentStudentId !== null && $agentStudentId > 0) {
            return $this->resolveStudentForAgent($agentUser, $agentStudentId);
        }

        if ($studentUserId !== null && $studentUserId > 0) {
            return $this->resolveReferralStudentForAgent($agentUser, $studentUserId);
        }

        throw ValidationException::withMessages([
            'agent_student_id' => ['Please select a student for this booking.'],
        ]);
    }

    /**
     * @return array{0: User, 1: int, 2: int}
     */
    public function resolveStudentForAgent(User $agentUser, int $agentStudentId): array
    {
        if (! $agentUser->hasRole('lg_agent')) {
            throw ValidationException::withMessages([
                'agent_student_id' => ['Only agents can book on behalf of students.'],
            ]);
        }

        $agent = Agent::query()->where('user_id', $agentUser->id)->first();
        if (! $agent) {
            throw ValidationException::withMessages([
                'agent_student_id' => ['Agent profile not found.'],
            ]);
        }

        $agentStudent = AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->where('id', $agentStudentId)
            ->first();

        if (! $agentStudent) {
            throw ValidationException::withMessages([
                'agent_student_id' => ['Selected student does not belong to this agent.'],
            ]);
        }

        if (! $agentStudent->student_user_id) {
            throw ValidationException::withMessages([
                'agent_student_id' => ['This student account is not fully set up yet.'],
            ]);
        }

        $studentUser = User::query()->find($agentStudent->student_user_id);
        if (! $studentUser) {
            throw ValidationException::withMessages([
                'agent_student_id' => ['Student user account not found.'],
            ]);
        }

        return [$studentUser, $agent->id, $agentUser->id];
    }

    /**
     * @return array{0: User, 1: int, 2: int}
     */
    public function resolveReferralStudentForAgent(User $agentUser, int $studentUserId): array
    {
        if (! $agentUser->hasRole('lg_agent')) {
            throw ValidationException::withMessages([
                'student_user_id' => ['Only agents can book on behalf of students.'],
            ]);
        }

        $agent = Agent::query()->where('user_id', $agentUser->id)->first();
        if (! $agent) {
            throw ValidationException::withMessages([
                'student_user_id' => ['Agent profile not found.'],
            ]);
        }

        $studentUser = User::query()
            ->where('role', 'lg_student')
            ->find($studentUserId);

        if (! $studentUser) {
            throw ValidationException::withMessages([
                'student_user_id' => ['Student user account not found.'],
            ]);
        }

        $isReferral = ReferralAttribution::query()
            ->where('referred_user_id', $studentUser->id)
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->exists();

        if (! $isReferral) {
            throw ValidationException::withMessages([
                'student_user_id' => ['Selected student did not join through your referral link.'],
            ]);
        }

        return [$studentUser, $agent->id, $agentUser->id];
    }

    public function isAgent(User $user): bool
    {
        return $user->hasRole('lg_agent');
    }
}
