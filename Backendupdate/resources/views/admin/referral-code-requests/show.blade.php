@extends('layouts.admin')

@section('title', 'Code Request #' . $codeRequest->id)
@section('header', 'Referral Code Request')

@section('content')
<div class="max-w-4xl">
    @include('admin.affiliates._nav')

    @if(session('success'))
        <div class="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{{ session('success') }}</div>
    @endif

    <div class="mb-4 flex items-center justify-between">
        <div>
            <p class="font-mono text-lg text-gray-900 dark:text-white">{{ $codeRequest->current_code }} → {{ $codeRequest->requested_code }}</p>
            <p class="text-sm text-gray-500">{{ ucfirst($codeRequest->status) }} · Request #{{ $codeRequest->id }}</p>
        </div>
        @if($codeRequest->status === 'pending')
            <a href="{{ route('admin.referral-code-requests.edit', $codeRequest) }}" class="rounded-lg bg-primary-600 px-4 py-2 text-sm text-white">Review</a>
        @endif
    </div>

    <div class="grid gap-6 md:grid-cols-2">
        <div class="rounded-xl border border-gray-100 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h3 class="mb-4 text-sm font-semibold uppercase text-gray-500">Agent</h3>
            <dl class="space-y-2 text-sm">
                <div><dt class="text-gray-500">Name</dt><dd class="text-gray-900 dark:text-white">{{ $codeRequest->agent?->user?->name }}</dd></div>
                <div><dt class="text-gray-500">Email</dt><dd class="text-gray-900 dark:text-white">{{ $codeRequest->agent?->user?->email }}</dd></div>
                <div><dt class="text-gray-500">Current code</dt><dd class="font-mono text-gray-900 dark:text-white">{{ $codeRequest->current_code }}</dd></div>
                <div><dt class="text-gray-500">Requested code</dt><dd class="font-mono font-medium text-gray-900 dark:text-white">{{ $codeRequest->requested_code }}</dd></div>
                <div><dt class="text-gray-500">Submitted</dt><dd class="text-gray-900 dark:text-white">{{ $codeRequest->created_at?->format('Y-m-d H:i') }}</dd></div>
            </dl>
        </div>

        <div class="rounded-xl border border-gray-100 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h3 class="mb-4 text-sm font-semibold uppercase text-gray-500">Review</h3>
            <dl class="space-y-2 text-sm">
                <div><dt class="text-gray-500">Status</dt><dd class="text-gray-900 dark:text-white">{{ ucfirst($codeRequest->status) }}</dd></div>
                <div><dt class="text-gray-500">Reviewed by</dt><dd class="text-gray-900 dark:text-white">{{ $codeRequest->reviewer?->name ?: '—' }}</dd></div>
                <div><dt class="text-gray-500">Reviewed at</dt><dd class="text-gray-900 dark:text-white">{{ $codeRequest->reviewed_at?->format('Y-m-d H:i') ?: '—' }}</dd></div>
            </dl>
            @if($codeRequest->admin_notes)
                <div class="mt-4">
                    <h4 class="text-xs font-semibold uppercase text-gray-500">Admin notes</h4>
                    <p class="mt-1 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{{ $codeRequest->admin_notes }}</p>
                </div>
            @endif
        </div>
    </div>

    <div class="mt-6">
        <a href="{{ route('admin.referral-code-requests.index') }}" class="text-sm text-primary-600 hover:underline">← Back to code requests</a>
    </div>
</div>
@endsection
