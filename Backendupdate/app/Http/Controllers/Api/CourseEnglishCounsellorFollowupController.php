<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CounsellorFollowup;
use App\Models\User;
use App\Services\Staff\CounsellorFollowupService;
use App\Services\Staff\FollowupTemplateMailService;
use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CourseEnglishCounsellorFollowupController extends Controller
{
    public function __construct(
        private readonly CounsellorFollowupService $followupService,
        private readonly FollowupTemplateMailService $templateMailService,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $paginator = $this->followupService->paginate($request, $user->id, false);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'data' => $this->followupService
                ->mapListCollection($paginator->items(), $locale)
                ->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'statuses' => CounsellorFollowupStatus::labels($request->query('student_type')),
                'statuses_self_funded' => CounsellorFollowupStatus::labels(CounsellorFollowupEnums::STUDENT_TYPE_SELF_FUNDED),
                'statuses_sponsored' => CounsellorFollowupStatus::labels(CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED),
                'student_types' => CounsellorFollowupEnums::studentTypeLabels(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $data = $this->validated($request, true);
        $data['assigned_to'] = $user->id;

        $followup = $this->followupService->create($user, $data);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => 'Follow-up created.',
            'data' => $this->followupService->mapDetailPayload($followup, $locale, $user->id),
        ], 201);
    }

    public function show(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()
            ->with(['studentSource', 'assignee', 'student', 'events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)])
            ->find($followup);

        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'data' => $this->followupService->mapDetailPayload($model, $locale, $user->id),
        ]);
    }

    public function update(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $this->validated($request, false);
        unset($data['assigned_to']);

        if (($data['sent_initial_pay_to_team'] ?? null) === CounsellorFollowupEnums::TRI_YES) {
            throw ValidationException::withMessages([
                'sent_initial_pay_to_team' => [
                    'Use Send with attachments to mark Ask Initial/Full Pay as Yes.',
                ],
            ]);
        }

        $updated = $this->followupService->update($model, $user, $data);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => 'Follow-up updated.',
            'data' => $this->followupService->mapDetailPayload(
                $updated->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ]);
    }

    public function addNote(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $request->validate([
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $updated = $this->followupService->appendNote($model, $user, $data['message']);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => 'Note added.',
            'data' => $this->followupService->mapDetailPayload(
                $updated->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ]);
    }

    public function linkStudent(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $mode = $request->input('mode', 'link');

        if ($mode === 'create') {
            $studentData = $request->validate([
                'name' => ['required', 'string', 'max:255'],
                'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
                'phone' => ['required', 'string', 'max:50'],
                'birth_date' => ['nullable', 'date', 'before:today'],
                'country' => ['nullable', 'string', 'max:255'],
                'student_source_id' => ['required', 'integer', 'exists:student_sources,id'],
            ]);

            $phone = \App\Support\PhoneNumber::normalize($studentData['phone']);
            if (! $phone) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'phone' => ['Enter a valid mobile number.'],
                ]);
            }
            if (User::query()->where('phone', $phone)->exists()) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'phone' => ['This phone number is already registered.'],
                ]);
            }
            $studentData['phone'] = $phone;
            if (empty($studentData['email'])) {
                $studentData['email'] = null;
            }

            $updated = $this->followupService->createAndLinkStudent($model, $user, $studentData);
        } else {
            $data = $request->validate([
                'student_user_id' => ['required', 'integer', 'exists:users,id'],
            ]);
            $updated = $this->followupService->linkStudent($model, $user, (int) $data['student_user_id']);
        }

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => 'Student linked.',
            'data' => $this->followupService->mapDetailPayload(
                $updated->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ]);
    }

    public function extend(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $overrides = $request->validate([
            'start_date' => ['nullable', 'date'],
            'weeks' => ['nullable', 'integer', 'min:0', 'max:520'],
            'school_name' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'status' => ['nullable', 'string', Rule::in(CounsellorFollowupStatus::ALL)],
        ]);

        $new = $this->followupService->extend($model, $user, $overrides);
        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => 'Extension follow-up created.',
            'data' => $this->followupService->mapDetailPayload(
                $new->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ], 201);
    }

    public function sendChecklistMail(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()
            ->with(['student', 'assignee'])
            ->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $request->validate([
            'field' => ['required', 'string', Rule::in(FollowupTemplateMailService::MAILABLE_CHECKLIST_FIELDS)],
            'value' => ['required', 'string', Rule::in([CounsellorFollowupEnums::TRI_YES])],
            'mail_action' => ['nullable', 'string', Rule::in(FollowupTemplateMailService::MAIL_ACTIONS)],
            'full_pay' => ['nullable', 'boolean'],
            'attach_items' => ['nullable', 'array'],
            'attach_items.*' => ['string', Rule::in(['quote', 'id', 'optional'])],
            'attachments' => ['nullable', 'array'],
            'attachments.*' => ['file', 'max:15360'],
        ]);

        $field = (string) $data['field'];
        $mailAction = (string) ($data['mail_action'] ?? FollowupTemplateMailService::MAIL_ACTION_DEFAULT);
        $fullPay = $request->boolean('full_pay');
        $attachItems = array_values(array_unique($data['attach_items'] ?? []));

        if ($field === FollowupTemplateMailService::FIELD_VISA_TO_SCHOOL
            && ! in_array($mailAction, [
                FollowupTemplateMailService::MAIL_ACTION_SEND_VISA,
                FollowupTemplateMailService::MAIL_ACTION_REMINDER,
            ], true)) {
            throw ValidationException::withMessages([
                'mail_action' => ['Choose send visa or reminder for this checklist step.'],
            ]);
        }

        if ($field === FollowupTemplateMailService::FIELD_FLIGHT_DETAILS_TO_SCHOOL
            && $mailAction !== FollowupTemplateMailService::MAIL_ACTION_SEND_TO_SCHOOL) {
            throw ValidationException::withMessages([
                'mail_action' => ['Choose send to school for this checklist step.'],
            ]);
        }

        if ($field === FollowupTemplateMailService::FIELD_FINAL_ACCOMMODATION_TO_STUDENT
            && $mailAction !== FollowupTemplateMailService::MAIL_ACTION_REQUEST_FROM_TEAM) {
            throw ValidationException::withMessages([
                'mail_action' => ['Choose request from team for this checklist step.'],
            ]);
        }

        if ($field === FollowupTemplateMailService::FIELD_CONFIRMED_PRICE_ACCOMMODATION
            && ! in_array($mailAction, [
                FollowupTemplateMailService::MAIL_ACTION_ATTACH,
                FollowupTemplateMailService::MAIL_ACTION_REMINDER,
            ], true)) {
            throw ValidationException::withMessages([
                'mail_action' => ['Choose attach or reminder for this checklist step.'],
            ]);
        }

        $requireUploads = $field === FollowupTemplateMailService::FIELD_INITIAL_PAY_TO_TEAM
            || ($field === FollowupTemplateMailService::FIELD_VISA_TO_SCHOOL
                && $mailAction === FollowupTemplateMailService::MAIL_ACTION_SEND_VISA)
            || ($field === FollowupTemplateMailService::FIELD_CONFIRMED_PRICE_ACCOMMODATION
                && $mailAction === FollowupTemplateMailService::MAIL_ACTION_ATTACH)
            || ($field === FollowupTemplateMailService::FIELD_FLIGHT_DETAILS_TO_SCHOOL
                && $mailAction === FollowupTemplateMailService::MAIL_ACTION_SEND_TO_SCHOOL);

        if ($field === FollowupTemplateMailService::FIELD_CONFIRMED_PRICE_ACCOMMODATION
            && $mailAction === FollowupTemplateMailService::MAIL_ACTION_ATTACH
            && $attachItems === []) {
            throw ValidationException::withMessages([
                'attach_items' => ['Choose at least one item: Quote, ID, or Optional.'],
            ]);
        }

        // Reminder-only fields: email does not mark Yes (Yes is a normal checklist update).
        $markYes = ! in_array($field, FollowupTemplateMailService::REMINDER_ONLY_FIELDS, true);

        if ($requireUploads && empty($data['attachments'])) {
            throw ValidationException::withMessages([
                'attachments' => ['Attach at least one file before sending.'],
            ]);
        }

        $updated = $this->templateMailService->sendChecklistYesMail(
            $model,
            $user,
            $field,
            $data['attachments'] ?? [],
            requireUploads: $requireUploads,
            markYes: $markYes,
            mailAction: $mailAction,
            fullPay: $fullPay,
            attachmentItems: $attachItems,
        );

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => $markYes ? 'Email sent and checklist updated.' : 'Email sent.',
            'data' => $this->followupService->mapDetailPayload(
                $updated->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ]);
    }

    public function setCoursePeriod(Request $request, int $followup): JsonResponse
    {
        $user = $this->resolveCounsellor($request);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'User is not a counsellor.'], 403);
        }

        $model = CounsellorFollowup::query()->find($followup);
        if (! $model) {
            return response()->json(['success' => false, 'message' => 'Follow-up not found.'], 404);
        }

        if (! $this->followupService->userCanAccess($user, $model)) {
            return response()->json(['success' => false, 'message' => 'Access denied.'], 403);
        }

        $data = $request->validate([
            'source' => ['required', 'string', Rule::in(['booking', 'manual'])],
            'booking_type' => ['required_if:source,booking', 'nullable', 'string', Rule::in(['language_course', 'online_course'])],
            'booking_id' => ['required_if:source,booking', 'nullable', 'integer', 'min:1'],
            'school' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'course' => ['nullable', 'string', 'max:255'],
            'start_date' => ['nullable', 'date'],
            'weeks' => ['nullable', 'integer', 'min:0', 'max:520'],
        ]);

        if ($data['source'] === 'booking') {
            $updated = $this->followupService->attachBookingAsAgreed(
                $model,
                $user,
                (string) $data['booking_type'],
                (int) $data['booking_id'],
            );
            $message = 'Booking attached as agreed course.';
        } else {
            $updated = $this->followupService->setManualCoursePeriod($model, $user, [
                'school' => $data['school'] ?? null,
                'city' => $data['city'] ?? null,
                'course' => $data['course'] ?? null,
                'start_date' => $data['start_date'] ?? null,
                'weeks' => array_key_exists('weeks', $data) ? $data['weeks'] : null,
            ]);
            $message = 'Course period saved.';
        }

        $locale = $request->query('locale', 'en') === 'ar' ? 'ar' : 'en';

        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $this->followupService->mapDetailPayload(
                $updated->load(['events' => fn ($q) => $q->with('actor')->latest('created_at')->limit(100)]),
                $locale,
                $user->id,
            ),
        ]);
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, bool $creating): array
    {
        $nullableKeys = [
            'phone', 'email', 'school_name', 'start_date', 'notes', 'discount_pay_note',
            'student_source_id', 'student_user_id', 'weeks', 'assigned_to',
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
            'school_name' => ['nullable', 'string', 'max:255'],
            'start_date' => ['nullable', 'date'],
            'weeks' => ['nullable', 'integer', 'min:0', 'max:520'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'discount_pay_note' => ['nullable', 'string', 'max:10000'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'last_update_at' => ['sometimes', 'date'],
        ];

        foreach (CounsellorFollowupEnums::checklistAllowedValues() as $field => $allowed) {
            $rules[$field] = ['nullable', 'string', Rule::in($allowed)];
        }

        return $request->validate($rules);
    }

    private function resolveCounsellor(Request $request): ?User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return null;
        }

        return $user->hasRole('counsellor') ? $user : null;
    }
}
