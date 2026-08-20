@extends('layouts.admin')

@section('title', 'Review Code Request')
@section('header', 'Review Referral Code Request')

@section('content')
<div class="max-w-3xl">
    @include('admin.affiliates._nav')

    <form method="POST" action="{{ route('admin.referral-code-requests.update', $codeRequest) }}" class="space-y-6 rounded-xl border border-gray-100 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        @csrf
        @method('PUT')

        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Agent</label>
            <p class="text-gray-900 dark:text-white">{{ $codeRequest->agent?->user?->name }}</p>
            <p class="text-sm text-gray-500">{{ $codeRequest->agent?->user?->email }}</p>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
            <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Current code</label>
                <p class="font-mono text-gray-900 dark:text-white">{{ $codeRequest->current_code }}</p>
            </div>
            <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Requested code</label>
                <p class="font-mono font-medium text-gray-900 dark:text-white">{{ $codeRequest->requested_code }}</p>
            </div>
        </div>

        <div>
            <label for="status" class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Decision</label>
            <select id="status" name="status" class="w-full rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                <option value="approved" @selected(old('status') === 'approved')>Approve</option>
                <option value="rejected" @selected(old('status') === 'rejected')>Reject</option>
            </select>
            <p class="mt-1 text-xs text-gray-500">Approving will immediately update the agent's referral code and link.</p>
        </div>

        <div>
            <label for="admin_notes" class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Admin notes (optional)</label>
            <textarea id="admin_notes" name="admin_notes" rows="4" class="w-full rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white">{{ old('admin_notes', $codeRequest->admin_notes) }}</textarea>
        </div>

        <div class="flex gap-3">
            <button type="submit" class="rounded-lg bg-primary-600 px-5 py-2 text-sm text-white">Submit decision</button>
            <a href="{{ route('admin.referral-code-requests.show', $codeRequest) }}" class="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</a>
        </div>
    </form>
</div>
@endsection
