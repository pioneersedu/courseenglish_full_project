@extends('layouts.admin')

@section('title', 'Referral Code Requests')
@section('header', 'Referral Code Requests')

@section('content')
<div class="max-w-7xl">
    @include('admin.affiliates._nav')

    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap gap-2">
            <a href="{{ route('admin.referral-code-requests.index') }}" class="rounded-lg px-4 py-2 text-sm font-medium {{ !$activeStatus ? 'bg-primary-600 text-white' : 'border border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300' }}">All</a>
            @foreach($statuses as $status)
                <a href="{{ route('admin.referral-code-requests.index', ['status' => $status]) }}" class="rounded-lg px-4 py-2 text-sm font-medium {{ $activeStatus === $status ? 'bg-primary-600 text-white' : 'border border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300' }}">{{ ucfirst($status) }}</a>
            @endforeach
        </div>
        <form method="GET" class="flex flex-wrap gap-2">
            @if($activeStatus)<input type="hidden" name="status" value="{{ $activeStatus }}">@endif
            <input type="search" name="search" value="{{ $search }}" placeholder="Agent, code..." class="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
            <button type="submit" class="rounded-lg bg-gray-100 px-4 py-2 text-sm dark:bg-gray-700">Filter</button>
        </form>
    </div>

    <div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <table class="min-w-full divide-y divide-gray-100 dark:divide-gray-700">
            <thead class="bg-gray-50 dark:bg-gray-900/40">
                <tr>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Agent</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Current Code</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Requested Code</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
                    <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Requested</th>
                    <th class="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-500">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                @forelse($requests as $codeRequest)
                    <tr>
                        <td class="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                            {{ $codeRequest->agent?->user?->name }}
                            <div class="text-xs text-gray-500">{{ $codeRequest->agent?->user?->email }}</div>
                        </td>
                        <td class="px-4 py-3 font-mono text-sm text-gray-700 dark:text-gray-300">{{ $codeRequest->current_code }}</td>
                        <td class="px-4 py-3 font-mono text-sm font-medium text-gray-900 dark:text-white">{{ $codeRequest->requested_code }}</td>
                        <td class="px-4 py-3">
                            <span class="inline-flex rounded-full px-2 py-0.5 text-xs font-medium
                                {{ $codeRequest->status === 'approved' ? 'bg-green-100 text-green-700' : ($codeRequest->status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700') }}">
                                {{ ucfirst($codeRequest->status) }}
                            </span>
                        </td>
                        <td class="px-4 py-3 text-sm text-gray-500">{{ $codeRequest->created_at?->format('Y-m-d H:i') }}</td>
                        <td class="px-4 py-3 text-right">
                            <a href="{{ route('admin.referral-code-requests.show', $codeRequest) }}" class="p-1 text-gray-400 hover:text-primary-600"><i class="fa-solid fa-eye"></i></a>
                            @if($codeRequest->status === 'pending')
                                <a href="{{ route('admin.referral-code-requests.edit', $codeRequest) }}" class="p-1 text-gray-400 hover:text-primary-600"><i class="fa-solid fa-pen-to-square"></i></a>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-sm text-gray-500">No referral code requests found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="mt-4">{{ $requests->links() }}</div>
</div>
@endsection
