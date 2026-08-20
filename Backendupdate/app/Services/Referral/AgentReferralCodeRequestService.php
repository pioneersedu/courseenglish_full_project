<?php

namespace App\Services\Referral;

use App\Models\Agent;
use App\Models\AgentReferralCodeRequest;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AgentReferralCodeRequestService
{
    public function __construct(
        private readonly ReferralService $referralService,
    ) {
    }

    public function pendingForAgent(Agent $agent): ?AgentReferralCodeRequest
    {
        return AgentReferralCodeRequest::query()
            ->where('agent_id', $agent->id)
            ->where('status', AgentReferralCodeRequest::STATUS_PENDING)
            ->latest('id')
            ->first();
    }

    public function submit(Agent $agent, string $code): AgentReferralCodeRequest
    {
        if ($this->pendingForAgent($agent)) {
            throw ValidationException::withMessages([
                'referral_code' => ['You already have a pending code change request.'],
            ]);
        }

        $normalized = $this->normalizeCode($code);

        if ($normalized === strtoupper($agent->referral_code ?? '')) {
            throw ValidationException::withMessages([
                'referral_code' => ['The requested code is the same as your current code.'],
            ]);
        }

        if (! $this->referralService->isCodeAvailable($normalized, $agent->id, null)) {
            throw ValidationException::withMessages([
                'referral_code' => ['This referral code is already taken.'],
            ]);
        }

        return AgentReferralCodeRequest::create([
            'agent_id' => $agent->id,
            'current_code' => $agent->referral_code,
            'requested_code' => $normalized,
            'status' => AgentReferralCodeRequest::STATUS_PENDING,
        ]);
    }

    public function approve(AgentReferralCodeRequest $request, User $admin, ?string $notes = null): AgentReferralCodeRequest
    {
        if (! $request->isPending()) {
            throw ValidationException::withMessages([
                'status' => ['This request has already been reviewed.'],
            ]);
        }

        $agent = $request->agent;

        if (! $this->referralService->isCodeAvailable($request->requested_code, $agent->id, null)) {
            throw ValidationException::withMessages([
                'requested_code' => ['This referral code is no longer available.'],
            ]);
        }

        $this->referralService->updateAgentReferralCode($agent, $request->requested_code);

        $request->update([
            'status' => AgentReferralCodeRequest::STATUS_APPROVED,
            'admin_notes' => $notes,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
        ]);

        return $request->fresh(['agent.user', 'reviewer']);
    }

    public function reject(AgentReferralCodeRequest $request, User $admin, ?string $notes = null): AgentReferralCodeRequest
    {
        if (! $request->isPending()) {
            throw ValidationException::withMessages([
                'status' => ['This request has already been reviewed.'],
            ]);
        }

        $request->update([
            'status' => AgentReferralCodeRequest::STATUS_REJECTED,
            'admin_notes' => $notes,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
        ]);

        return $request->fresh(['agent.user', 'reviewer']);
    }

    public function mapPayload(AgentReferralCodeRequest $request): array
    {
        return [
            'id' => $request->id,
            'current_code' => $request->current_code,
            'requested_code' => $request->requested_code,
            'status' => $request->status,
            'admin_notes' => $request->admin_notes,
            'reviewed_at' => $request->reviewed_at?->toIso8601String(),
            'created_at' => $request->created_at?->toIso8601String(),
        ];
    }

    private function normalizeCode(string $code): string
    {
        $normalized = Str::upper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');

        if (strlen($normalized) < 4 || strlen($normalized) > 20) {
            throw ValidationException::withMessages([
                'referral_code' => ['Referral code must be 4-20 alphanumeric characters.'],
            ]);
        }

        return $normalized;
    }
}
