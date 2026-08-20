<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CounsellorFollowup;
use App\Models\StudentSource;
use App\Models\User;
use App\Services\Staff\CounsellorFollowupService;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class CounsellorFollowupController extends Controller
{
    public function __construct(
        private readonly CounsellorFollowupService $followupService,
    ) {
    }

    public function index(Request $request): View
    {
        $followups = $this->followupService->paginate($request, null, true);
        $counsellors = User::query()
            ->where(function ($q) {
                $q->where('role', 'counsellor')
                    ->orWhereHas('roles', fn ($r) => $r->where('slug', 'counsellor'));
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email']);
        $sources = StudentSource::query()->orderBy('sort_order')->orderBy('name')->get();

        return view('admin.counsellor-followups.index', [
            'followups' => $followups,
            'counsellors' => $counsellors,
            'sources' => $sources,
            'statuses' => CounsellorFollowupStatus::labels($request->input('student_type')),
            'studentTypes' => CounsellorFollowupEnums::studentTypeLabels(),
            'filters' => $request->only([
                'search', 'status', 'student_type', 'student_source_id', 'assigned_to', 'active_only',
            ]),
        ]);
    }

    public function create(): View
    {
        return view('admin.counsellor-followups.create', $this->formData());
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request, true);
        $actor = $request->user();
        $followup = $this->followupService->create($actor, $data);

        return redirect()
            ->route('admin.counsellor-followups.show', $followup)
            ->with('success', 'Follow-up created.');
    }

    public function show(CounsellorFollowup $counsellorFollowup): View
    {
        $counsellorFollowup->load([
            'studentSource',
            'assignee',
            'creator',
            'student',
            'events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100),
        ]);

        $related = $this->followupService->relatedBookingsAndQuotations($counsellorFollowup);

        return view('admin.counsellor-followups.show', [
            'followup' => $counsellorFollowup,
            'bookings' => $related['bookings'],
            'quotations' => $related['quotations'],
            'statuses' => CounsellorFollowupStatus::labels(),
            'studentTypes' => CounsellorFollowupEnums::studentTypeLabels(),
        ]);
    }

    public function edit(CounsellorFollowup $counsellorFollowup): View
    {
        $counsellorFollowup->load(['studentSource', 'assignee', 'student']);

        return view('admin.counsellor-followups.edit', array_merge($this->formData($counsellorFollowup), [
            'followup' => $counsellorFollowup,
        ]));
    }

    public function update(Request $request, CounsellorFollowup $counsellorFollowup): RedirectResponse
    {
        $data = $this->validated($request, false);
        $this->followupService->update($counsellorFollowup, $request->user(), $data);

        return redirect()
            ->route('admin.counsellor-followups.show', $counsellorFollowup)
            ->with('success', 'Follow-up updated.');
    }

    public function destroy(CounsellorFollowup $counsellorFollowup): RedirectResponse
    {
        $name = $counsellorFollowup->name;
        $counsellorFollowup->delete();

        return redirect()
            ->route('admin.counsellor-followups.index')
            ->with('success', "Follow-up \"{$name}\" deleted.");
    }

    /** @return array<string, mixed> */
    private function formData(?CounsellorFollowup $followup = null): array
    {
        $studentType = $followup?->student_type;

        return [
            'counsellors' => User::query()
                ->where(function ($q) {
                    $q->where('role', 'counsellor')
                        ->orWhereHas('roles', fn ($r) => $r->where('slug', 'counsellor'));
                })
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
            'sources' => StudentSource::query()->orderBy('sort_order')->orderBy('name')->get(),
            'statuses' => CounsellorFollowupStatus::labels($studentType),
            'studentTypes' => CounsellorFollowupEnums::studentTypeLabels(),
            'triStates' => CounsellorFollowupEnums::triStateLabels(),
            'checklist' => CounsellorFollowupEnums::checklistMeta($studentType),
            'yesNo' => [
                CounsellorFollowupEnums::TRI_YES => 'Yes',
                CounsellorFollowupEnums::TRI_NO => 'No',
            ],
        ];
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, bool $creating): array
    {
        $nullableKeys = [
            'phone', 'email', 'school_name', 'start_date', 'notes',
            'student_source_id', 'student_user_id', 'weeks',
            'student_picked_quote', 'confirmed_price_accommodation',
            'sent_initial_pay_to_team', 'confirm_initial_pay_to_school',
            'sent_confirmation_visa_to_student', 'sent_visa_to_school',
            'sent_full_pay_to_team', 'sent_flight_details_to_school', 'confirm_full_pay_to_school',
            'sent_final_accommodation_to_student',
            'pickup_followup_2_days_before', 'student_started', 'paid_to_student', 'want_to_extend',
        ];

        $merge = [];
        foreach ($nullableKeys as $key) {
            if ($request->has($key) && $request->input($key) === '') {
                $merge[$key] = null;
            }
        }
        foreach (array_keys(CounsellorFollowupEnums::checklistAllowedValues()) as $field) {
            if (! $request->has($field)) {
                continue;
            }
            $coerced = CounsellorFollowupEnums::coerceChecklistValue($field, $request->input($field));
            if ($coerced !== $request->input($field)) {
                $merge[$field] = $coerced;
            }
        }
        if ($merge !== []) {
            $request->merge($merge);
        }

        $rules = [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'student_type' => ['nullable', 'string', Rule::in(CounsellorFollowupEnums::STUDENT_TYPES)],
            'leads' => ['nullable', 'string', Rule::in(CounsellorFollowupEnums::LEADS)],
            'status' => ['nullable', 'string', Rule::in(CounsellorFollowupStatus::ALL)],
            'student_source_id' => ['nullable', 'integer', 'exists:student_sources,id'],
            'student_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_to' => [$creating ? 'required' : 'sometimes', 'integer', 'exists:users,id'],
            'school_name' => ['nullable', 'string', 'max:255'],
            'start_date' => ['nullable', 'date'],
            'weeks' => ['nullable', 'integer', 'min:0', 'max:520'],
            'notes' => ['nullable', 'string', 'max:10000'],
        ];

        foreach (CounsellorFollowupEnums::checklistAllowedValues() as $field => $allowed) {
            $rules[$field] = ['nullable', 'string', Rule::in($allowed)];
        }

        return $request->validate($rules);
    }
}
