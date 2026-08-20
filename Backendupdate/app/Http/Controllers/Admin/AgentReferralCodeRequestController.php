<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AgentReferralCodeRequest;
use App\Services\Referral\AgentReferralCodeRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class AgentReferralCodeRequestController extends Controller
{
    public function __construct(
        private readonly AgentReferralCodeRequestService $requestService,
    ) {
    }

    public function index(Request $request): View
    {
        $status = $request->query('status');
        $search = trim((string) $request->query('search', ''));

        $requests = AgentReferralCodeRequest::query()
            ->with(['agent.user', 'reviewer'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('requested_code', 'like', "%{$search}%")
                        ->orWhere('current_code', 'like', "%{$search}%")
                        ->orWhereHas('agent.user', fn ($uq) => $uq
                            ->where('email', 'like', "%{$search}%")
                            ->orWhere('name', 'like', "%{$search}%"));
                });
            })
            ->orderByDesc('created_at')
            ->paginate(25)
            ->withQueryString();

        return view('admin.referral-code-requests.index', [
            'requests' => $requests,
            'statuses' => AgentReferralCodeRequest::STATUSES,
            'activeStatus' => $status,
            'search' => $search,
        ]);
    }

    public function show(AgentReferralCodeRequest $referralCodeRequest): View
    {
        $referralCodeRequest->load(['agent.user', 'reviewer']);

        return view('admin.referral-code-requests.show', [
            'codeRequest' => $referralCodeRequest,
            'statuses' => AgentReferralCodeRequest::STATUSES,
        ]);
    }

    public function edit(AgentReferralCodeRequest $referralCodeRequest): View
    {
        $referralCodeRequest->load(['agent.user']);

        return view('admin.referral-code-requests.edit', [
            'codeRequest' => $referralCodeRequest,
            'statuses' => AgentReferralCodeRequest::STATUSES,
        ]);
    }

    public function update(Request $request, AgentReferralCodeRequest $referralCodeRequest): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in([
                AgentReferralCodeRequest::STATUS_APPROVED,
                AgentReferralCodeRequest::STATUS_REJECTED,
            ])],
            'admin_notes' => ['nullable', 'string'],
        ]);

        if ($data['status'] === AgentReferralCodeRequest::STATUS_APPROVED) {
            $this->requestService->approve(
                $referralCodeRequest,
                $request->user(),
                $data['admin_notes'] ?? null,
            );
        } else {
            $this->requestService->reject(
                $referralCodeRequest,
                $request->user(),
                $data['admin_notes'] ?? null,
            );
        }

        return redirect()
            ->route('admin.referral-code-requests.show', $referralCodeRequest)
            ->with('success', 'Referral code request updated successfully.');
    }
}
