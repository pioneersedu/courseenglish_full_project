@extends('layouts.admin')

@section('title', 'Follow-up #'.$followup->id)
@section('header', $followup->name)

@section('content')
<div class="mx-auto max-w-5xl space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
            <p class="text-sm text-gray-500">#{{ $followup->id }} · Updated {{ optional($followup->updated_at)->format('d M Y H:i') }}</p>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {{ \App\Support\CounsellorFollowupStatus::label($followup->status, $followup->student_type) }}
                · {{ $studentTypes[$followup->student_type] ?? $followup->student_type }}
                · {{ $followup->assignee?->name }}
            </p>
        </div>
        <div class="flex gap-2">
            <a href="{{ route('admin.counsellor-followups.index') }}" class="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600">Back</a>
            <a href="{{ route('admin.counsellor-followups.edit', $followup) }}" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white">Edit</a>
        </div>
    </div>

    <div class="grid gap-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:grid-cols-2">
        <div>
            <h3 class="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Contact</h3>
            <dl class="space-y-1 text-sm text-gray-600 dark:text-gray-300">
                <div>Phone: {{ $followup->phone ?: '—' }}</div>
                <div>Email: {{ $followup->email ?: '—' }}</div>
                <div>Source: {{ $followup->studentSource?->name ?: '—' }}</div>
                <div>Student user: {{ $followup->student_user_id ? '#'.$followup->student_user_id.' '.$followup->student?->name : '—' }}</div>
            </dl>
        </div>
        <div>
            <h3 class="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Course</h3>
            <dl class="space-y-1 text-sm text-gray-600 dark:text-gray-300">
                <div>School: {{ $followup->school_name ?: '—' }}</div>
                <div>Start: {{ optional($followup->start_date)->format('d M Y') ?: '—' }}</div>
                <div>Weeks: {{ $followup->weeks ?? '—' }}</div>
                <div>End: {{ optional($followup->end_date)->format('d M Y') ?: '—' }}</div>
            </dl>
        </div>
        <div class="md:col-span-2">
            <h3 class="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Ops checklist</h3>
            <div class="grid gap-2 text-sm text-gray-600 dark:text-gray-300 md:grid-cols-3">
                <div>Discount £: {{ $followup->discount_total_amount ?? '—' }}</div>
                <div>Paid to student: {{ $followup->paid_to_student ?: '—' }}</div>
                <div>Pickup: {{ $followup->pickup_arranged ?: '—' }}</div>
                <div>Payment received: {{ $followup->payment_received ?: '—' }}</div>
                <div>Emailed team: {{ $followup->emailed_receipt_to_team ?: '—' }}</div>
                <div>Paid to school: {{ $followup->paid_to_school ?: '—' }}</div>
                <div>Visa confirmation: {{ $followup->sent_visa_confirmation ?: '—' }}</div>
            </div>
            @if($followup->discount_pay_note)
                <p class="mt-3 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{{ $followup->discount_pay_note }}</p>
            @endif
        </div>
        @if($followup->notes)
            <div class="md:col-span-2">
                <h3 class="mb-2 text-sm font-semibold text-gray-900 dark:text-white">Notes</h3>
                <p class="whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">{{ $followup->notes }}</p>
            </div>
        @endif
    </div>

    <div class="rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h3 class="mb-3 text-sm font-semibold text-gray-900 dark:text-white">Linked bookings</h3>
        @forelse($bookings as $booking)
            <div class="border-b border-gray-50 py-2 text-sm dark:border-gray-700">
                {{ $booking['reference_no'] }} · {{ $booking['status'] }} · {{ $booking['school_name'] ?? $booking['type'] }}
            </div>
        @empty
            <p class="text-sm text-gray-500">No bookings linked.</p>
        @endforelse
    </div>

    <div class="rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h3 class="mb-3 text-sm font-semibold text-gray-900 dark:text-white">Activity timeline</h3>
        <ul class="space-y-3">
            @forelse($followup->events as $event)
                <li class="rounded-lg border border-gray-100 px-4 py-3 text-sm dark:border-gray-700">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-medium">{{ str_replace('_', ' ', $event->event_type) }}</span>
                        <span class="text-xs text-gray-500">{{ optional($event->created_at)->format('d M Y H:i') }}</span>
                    </div>
                    @if($event->message)
                        <p class="mt-1 whitespace-pre-wrap text-gray-600 dark:text-gray-300">{{ $event->message }}</p>
                    @endif
                    @if($event->actor)
                        <p class="mt-1 text-xs text-gray-400">{{ $event->actor->name }}</p>
                    @endif
                </li>
            @empty
                <li class="text-sm text-gray-500">No events yet.</li>
            @endforelse
        </ul>
    </div>
</div>
@endsection
