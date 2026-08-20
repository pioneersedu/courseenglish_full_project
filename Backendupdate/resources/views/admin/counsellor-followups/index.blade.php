@extends('layouts.admin')

@section('title', 'Counsellor Follow-ups')
@section('header', 'Counsellor Follow-ups')

@section('content')
<div class="max-w-7xl">
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-gray-500">CRM pipeline for counsellor student follow-ups.</p>
        <a href="{{ route('admin.counsellor-followups.create') }}" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">Add follow-up</a>
    </div>

    <form method="GET" class="mb-4 grid gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:grid-cols-3 xl:grid-cols-6">
        <input type="text" name="search" value="{{ $filters['search'] ?? '' }}" placeholder="Search name / phone / email" class="rounded-lg border-gray-300 text-sm dark:border-gray-600 dark:bg-gray-900">
        <select name="status" class="rounded-lg border-gray-300 text-sm dark:border-gray-600 dark:bg-gray-900">
            <option value="">All statuses</option>
            @foreach($statuses as $value => $label)
                <option value="{{ $value }}" @selected(($filters['status'] ?? '') === $value)>{{ $label }}</option>
            @endforeach
        </select>
        <select name="student_type" class="rounded-lg border-gray-300 text-sm dark:border-gray-600 dark:bg-gray-900">
            <option value="">All types</option>
            @foreach($studentTypes as $value => $label)
                <option value="{{ $value }}" @selected(($filters['student_type'] ?? '') === $value)>{{ $label }}</option>
            @endforeach
        </select>
        <select name="assigned_to" class="rounded-lg border-gray-300 text-sm dark:border-gray-600 dark:bg-gray-900">
            <option value="">All counsellors</option>
            @foreach($counsellors as $c)
                <option value="{{ $c->id }}" @selected((string) ($filters['assigned_to'] ?? '') === (string) $c->id)>{{ $c->name }}</option>
            @endforeach
        </select>
        <select name="student_source_id" class="rounded-lg border-gray-300 text-sm dark:border-gray-600 dark:bg-gray-900">
            <option value="">All sources</option>
            @foreach($sources as $source)
                <option value="{{ $source->id }}" @selected((string) ($filters['student_source_id'] ?? '') === (string) $source->id)>{{ $source->name }}</option>
            @endforeach
        </select>
        <div class="flex items-center gap-2">
            <label class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <input type="checkbox" name="active_only" value="1" @checked(!empty($filters['active_only']))>
                Active only
            </label>
            <button type="submit" class="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white dark:bg-gray-100 dark:text-gray-900">Filter</button>
        </div>
    </form>

    <div class="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <table class="min-w-full divide-y divide-gray-100 text-sm dark:divide-gray-700">
            <thead class="bg-gray-50 dark:bg-gray-900/40">
                <tr>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Updated</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Name</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Type</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Counsellor</th>
                    <th class="px-4 py-3 text-left font-medium text-gray-500">Period</th>
                    <th class="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
                @forelse($followups as $followup)
                    <tr>
                        <td class="px-4 py-3 text-gray-500">{{ optional($followup->updated_at)->format('d M Y') }}</td>
                        <td class="px-4 py-3">{{ \App\Support\CounsellorFollowupStatus::label($followup->status, $followup->student_type) }}</td>
                        <td class="px-4 py-3">
                            <div class="font-medium text-gray-900 dark:text-white">{{ $followup->name }}</div>
                            <div class="text-xs text-gray-500">{{ $followup->phone ?: $followup->email }}</div>
                        </td>
                        <td class="px-4 py-3">{{ $studentTypes[$followup->student_type] ?? $followup->student_type }}</td>
                        <td class="px-4 py-3">{{ $followup->assignee?->name }}</td>
                        <td class="px-4 py-3 text-xs text-gray-500">
                            @if($followup->start_date)
                                {{ $followup->start_date->format('d M Y') }} · {{ $followup->weeks }}w · {{ optional($followup->end_date)->format('d M Y') }}
                            @else
                                —
                            @endif
                        </td>
                        <td class="px-4 py-3 text-right">
                            <div class="inline-flex items-center justify-end gap-2">
                                <a href="{{ route('admin.counsellor-followups.show', $followup) }}" class="text-primary-600 hover:text-primary-700">View</a>
                                <a href="{{ route('admin.counsellor-followups.edit', $followup) }}" class="text-primary-600 hover:text-primary-700">Edit</a>
                                <form
                                    action="{{ route('admin.counsellor-followups.destroy', $followup) }}"
                                    method="POST"
                                    class="inline-flex"
                                    onsubmit="return confirm(@json('Delete follow-up for '.$followup->name.'? This cannot be undone.'))"
                                >
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="p-1 text-gray-400 transition-colors hover:text-red-600" title="Delete">
                                        <i class="fa-solid fa-trash-can"></i>
                                    </button>
                                </form>
                            </div>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7" class="px-4 py-8 text-center text-gray-500">No follow-ups found.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="mt-4">{{ $followups->links() }}</div>
</div>
@endsection
