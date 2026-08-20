<?php

namespace App\Services\Agent;

use App\Models\Agent;
use App\Models\AgentStudent;
use App\Models\ReferralAttribution;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

class AgentStudentQueryService
{
    public function paginate(Agent $agent, Request $request): LengthAwarePaginator
    {
        $scope = trim((string) $request->query('scope', 'my'));

        if ($scope === 'referrals') {
            return $this->paginateReferralStudents($agent, $request);
        }

        return $this->paginateManagedStudents($agent, $request);
    }

    public function paginateManagedStudents(Agent $agent, Request $request): LengthAwarePaginator
    {
        $perPage = max(1, min(100, (int) $request->input('per_page', 15)));
        $search = trim((string) $request->input('search', ''));

        $query = AgentStudent::query()
            ->where('agent_id', $agent->id)
            ->with(['studentUser.profile.nationalityCountry', 'studentUser.profile.studentSource'])
            ->orderByDesc('created_at');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return $query->paginate($perPage)->withQueryString();
    }

    public function paginateReferralStudents(Agent $agent, Request $request): LengthAwarePaginator
    {
        $perPage = max(1, min(100, (int) $request->input('per_page', 15)));
        $search = trim((string) $request->input('search', ''));

        $query = User::query()
            ->where('role', 'lg_student')
            ->whereIn('id', function ($sub) use ($agent) {
                $sub->select('referred_user_id')
                    ->from('referral_attributions')
                    ->where('referrer_type', 'agent')
                    ->where('referrer_agent_id', $agent->id);
            })
            ->when($search !== '', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%");
            })
            ->with(['profile.studentSource'])
            ->latest('id');

        return $query->paginate($perPage)->withQueryString();
    }

    public function referralStudentBelongsToAgent(Agent $agent, int $studentUserId): bool
    {
        return ReferralAttribution::query()
            ->where('referred_user_id', $studentUserId)
            ->where('referrer_type', 'agent')
            ->where('referrer_agent_id', $agent->id)
            ->exists();
    }
}
