<?php

namespace App\Policies;

use App\Models\CounsellorFollowup;
use App\Models\User;
use App\Services\Staff\CounsellorFollowupService;

class CounsellorFollowupPolicy
{
    public function __construct(
        private readonly CounsellorFollowupService $followupService,
    ) {
    }

    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['admin', 'team', 'counsellor'])
            || in_array($user->role, ['admin', 'team', 'counsellor'], true);
    }

    public function view(User $user, CounsellorFollowup $followup): bool
    {
        return $this->followupService->userCanAccess($user, $followup);
    }

    public function create(User $user): bool
    {
        return $this->viewAny($user);
    }

    public function update(User $user, CounsellorFollowup $followup): bool
    {
        return $this->followupService->userCanAccess($user, $followup);
    }
}
