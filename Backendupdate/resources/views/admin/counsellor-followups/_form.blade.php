@php
    $isEdit = isset($followup) && $followup->exists;
    $f = $followup ?? new \App\Models\CounsellorFollowup([
        'student_type' => 'self_funded',
        'status' => 'sent_quotes_ask_choose_pay_initial_fg',
    ]);
@endphp

<form method="POST"
      action="{{ $isEdit ? route('admin.counsellor-followups.update', $f) : route('admin.counsellor-followups.store') }}"
      class="space-y-6 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
    @csrf
    @if($isEdit) @method('PUT') @endif

    <div class="grid gap-4 md:grid-cols-2">
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name *</label>
            <input type="text" name="name" value="{{ old('name', $f->name) }}" required class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Assigned counsellor *</label>
            <select name="assigned_to" required class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
                <option value="">Select counsellor</option>
                @foreach($counsellors as $c)
                    <option value="{{ $c->id }}" @selected((string) old('assigned_to', $f->assigned_to) === (string) $c->id)>{{ $c->name }} ({{ $c->email }})</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
            <input type="text" name="phone" value="{{ old('phone', $f->phone) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
            <input type="email" name="email" value="{{ old('email', $f->email) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Student type</label>
            <select name="student_type" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
                @foreach($studentTypes as $value => $label)
                    <option value="{{ $value }}" @selected(old('student_type', $f->student_type) === $value)>{{ $label }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
            <select name="status" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
                @foreach($statuses as $value => $label)
                    <option value="{{ $value }}" @selected(old('status', $f->status) === $value)>{{ $label }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Source</label>
            <select name="student_source_id" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
                <option value="">—</option>
                @foreach($sources as $source)
                    <option value="{{ $source->id }}" @selected((string) old('student_source_id', $f->student_source_id) === (string) $source->id)>{{ $source->name }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Linked student user ID</label>
            <input type="number" name="student_user_id" value="{{ old('student_user_id', $f->student_user_id) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">School agreed</label>
            <input type="text" name="school_name" value="{{ old('school_name', $f->school_name) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Start date</label>
            <input type="date" name="start_date" value="{{ old('start_date', optional($f->start_date)->format('Y-m-d')) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Weeks</label>
            <input type="number" min="0" name="weeks" value="{{ old('weeks', $f->weeks) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
        <div>
            <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Discount total (£)</label>
            <input type="number" step="0.01" min="0" name="discount_total_amount" value="{{ old('discount_total_amount', $f->discount_total_amount) }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
        </div>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
        @foreach([
            'paid_to_student' => ['Paid to student', $triStates],
            'pickup_arranged' => ['Pickup arranged', $triStates],
            'emailed_receipt_to_team' => ['Emailed receipt to team', $triStates],
            'payment_received' => ['Payment received', $paymentReceived],
            'paid_to_school' => ['Paid to school', $yesNo],
            'sent_visa_confirmation' => ['Sent visa confirmation', $yesNo],
        ] as $field => [$label, $options])
            <div>
                <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{{ $label }}</label>
                <select name="{{ $field }}" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">
                    <option value="">—</option>
                    @foreach($options as $value => $optLabel)
                        <option value="{{ $value }}" @selected(old($field, $f->{$field}) === $value)>{{ $optLabel }}</option>
                    @endforeach
                </select>
            </div>
        @endforeach
    </div>

    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Discount / payment note</label>
        <textarea name="discount_pay_note" rows="3" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">{{ old('discount_pay_note', $f->discount_pay_note) }}</textarea>
    </div>
    <div>
        <label class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
        <textarea name="notes" rows="4" class="w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-900">{{ old('notes', $f->notes) }}</textarea>
    </div>

    <div class="flex gap-3">
        <button type="submit" class="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
            {{ $isEdit ? 'Save changes' : 'Create follow-up' }}
        </button>
        <a href="{{ $isEdit ? route('admin.counsellor-followups.show', $f) : route('admin.counsellor-followups.index') }}" class="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-600 dark:text-gray-300">Cancel</a>
    </div>
</form>
