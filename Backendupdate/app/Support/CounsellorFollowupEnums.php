<?php

namespace App\Support;

final class CounsellorFollowupEnums
{
    public const STUDENT_TYPE_SELF_FUNDED = 'self_funded';

    public const STUDENT_TYPE_SPONSORED = 'sponsored';

    public const STUDENT_TYPES = [
        self::STUDENT_TYPE_SELF_FUNDED,
        self::STUDENT_TYPE_SPONSORED,
    ];

    public const LEAD_HOT = 'hot';

    public const LEAD_WARM = 'warm';

    public const LEAD_COLD = 'cold';

    public const LEADS = [
        self::LEAD_HOT,
        self::LEAD_WARM,
        self::LEAD_COLD,
    ];

    public const TRI_YES = 'yes';

    public const TRI_NO = 'no';

    public const TRI_NO_NEED = 'no_need';

    public const EXTEND_ASK_LATER = 'ask_later';

    public const TRI_STATE = [
        self::TRI_YES,
        self::TRI_NO,
        self::TRI_NO_NEED,
    ];

    public const YES_NO = [
        self::TRI_YES,
        self::TRI_NO,
    ];

    public const YES_NO_NEED = [
        self::TRI_YES,
        self::TRI_NO_NEED,
    ];

    public const WANT_TO_EXTEND_OPTIONS = [
        self::TRI_YES,
        self::EXTEND_ASK_LATER,
        self::TRI_NO,
    ];

    /**
     * Self-funded order (also the canonical field list).
     * Full pay steps come before pickup follow-up.
     */
    public const CHECKLIST_FIELDS = [
        'student_picked_quote',
        'confirmed_price_accommodation',
        'sent_initial_pay_to_team',
        'confirm_initial_pay_to_school',
        'sent_confirmation_visa_to_student',
        'sent_visa_to_school',
        'sent_full_pay_to_team',
        'sent_flight_details_to_school',
        'confirm_full_pay_to_school',
        'sent_final_accommodation_to_student',
        'pickup_followup_2_days_before',
        'student_started',
        'paid_to_student',
        'want_to_extend',
    ];

    /**
     * Sponsored order: Final FG steps come after pickup follow-up.
     */
    public const CHECKLIST_FIELDS_SPONSORED = [
        'student_picked_quote',
        'confirmed_price_accommodation',
        'sent_initial_pay_to_team',
        'confirm_initial_pay_to_school',
        'sent_confirmation_visa_to_student',
        'sent_visa_to_school',
        'pickup_followup_2_days_before',
        'sent_full_pay_to_team',
        'sent_flight_details_to_school',
        'confirm_full_pay_to_school',
        'sent_final_accommodation_to_student',
        'student_started',
        'paid_to_student',
        'want_to_extend',
    ];

    /**
     * @return list<string>
     */
    public static function checklistFieldsForStudentType(?string $studentType): array
    {
        if ($studentType === self::STUDENT_TYPE_SPONSORED) {
            return self::CHECKLIST_FIELDS_SPONSORED;
        }

        return self::CHECKLIST_FIELDS;
    }

    /**
     * Allowed values per checklist field (empty string / null = unset).
     *
     * @return array<string, list<string>>
     */
    public static function checklistAllowedValues(): array
    {
        return [
            'student_picked_quote' => [self::TRI_YES],
            'confirmed_price_accommodation' => [self::TRI_YES],
            'sent_initial_pay_to_team' => [self::TRI_YES],
            'confirm_initial_pay_to_school' => [self::TRI_YES],
            'sent_confirmation_visa_to_student' => self::TRI_STATE,
            'sent_visa_to_school' => [self::TRI_YES],
            'sent_full_pay_to_team' => self::TRI_STATE,
            'sent_flight_details_to_school' => self::YES_NO_NEED,
            'confirm_full_pay_to_school' => self::TRI_STATE,
            'sent_final_accommodation_to_student' => [self::TRI_YES],
            'pickup_followup_2_days_before' => self::TRI_STATE,
            'student_started' => [self::TRI_YES],
            'paid_to_student' => self::YES_NO_NEED,
            'want_to_extend' => self::WANT_TO_EXTEND_OPTIONS,
        ];
    }

    /**
     * Normalize legacy checklist values before validation / save.
     * Yes-only fields: no_need → yes, no → null.
     */
    public static function coerceChecklistValue(string $field, mixed $value): mixed
    {
        if ($value === '' || $value === null) {
            return null;
        }

        $yesOnly = [
            'student_picked_quote',
            'confirmed_price_accommodation',
            'sent_initial_pay_to_team',
            'confirm_initial_pay_to_school',
            'sent_visa_to_school',
            'student_started',
        ];

        if (! in_array($field, $yesOnly, true)) {
            return $value;
        }

        if ($value === self::TRI_NO_NEED) {
            return self::TRI_YES;
        }

        if ($value === self::TRI_NO) {
            return null;
        }

        return $value;
    }

    /** @return array<string, string> */
    public static function checklistFieldLabels(?string $studentType = null): array
    {
        $sponsored = $studentType === self::STUDENT_TYPE_SPONSORED;

        return [
            'student_picked_quote' => 'Student picked a quote?',
            'confirmed_price_accommodation' => 'Confirmed Price & Accom & Got Invoices?',
            'sent_initial_pay_to_team' => $sponsored
                ? 'Ask Initial/Full FG'
                : 'Ask Initial/Full Pay',
            'confirm_initial_pay_to_school' => $sponsored
                ? 'Confirm Initial FG paid to school?'
                : 'Confirm Initial Pay paid to school?',
            'sent_confirmation_visa_to_student' => 'Sent Confirmation / Visa letter to Student?',
            'sent_visa_to_school' => 'Confirm Visa sent to School?',
            'sent_full_pay_to_team' => $sponsored
                ? 'Sent Final FG to team?'
                : 'Sent Full Pay to team?',
            'sent_flight_details_to_school' => 'Sent Flight Details to School?',
            'confirm_full_pay_to_school' => $sponsored
                ? 'Confirm Final FG paid to school?'
                : 'Confirm Full Pay paid to school?',
            'sent_final_accommodation_to_student' => 'Sent FINAL details of Accommodation to Student?',
            'pickup_followup_2_days_before' => 'Follow up 2 days before travel that Pickup still confirmed?',
            'student_started' => 'Student Started?',
            'paid_to_student' => 'Paid to student?',
            'want_to_extend' => 'Want to extend?',
        ];
    }

    /** Values that unlock the next checklist step for a field. */
    public static function isChecklistStepDone(string $field, ?string $value): bool
    {
        if ($value === null || $value === '') {
            return false;
        }

        $allowed = self::checklistAllowedValues()[$field] ?? [];

        // Yes-only unlock.
        if (in_array($field, [
            'student_picked_quote',
            'confirmed_price_accommodation',
            'sent_visa_to_school',
            'sent_final_accommodation_to_student',
            'student_started',
        ], true)) {
            return $value === self::TRI_YES;
        }

        // Yes-only in UI; legacy no_need still unlocks so existing rows stay open.
        if ($field === 'sent_initial_pay_to_team' || $field === 'confirm_initial_pay_to_school') {
            return $value === self::TRI_YES || $value === self::TRI_NO_NEED;
        }

        // Yes or No need unlocks the next checklist step.
        if ($field === 'paid_to_student' || $field === 'sent_flight_details_to_school') {
            return in_array($value, self::YES_NO_NEED, true);
        }

        // Want to extend answered (any choice closes the step).
        if ($field === 'want_to_extend') {
            return in_array($value, self::WANT_TO_EXTEND_OPTIONS, true);
        }

        // Tri-state fields: yes or no_need unlock; plain "no" does not.
        if ($allowed === self::TRI_STATE) {
            return in_array($value, [self::TRI_YES, self::TRI_NO_NEED], true);
        }

        return in_array($value, $allowed, true) && $value !== self::TRI_NO;
    }

    /** @return array<string, string> */
    public static function studentTypeLabels(): array
    {
        return [
            self::STUDENT_TYPE_SELF_FUNDED => 'Self-funded',
            self::STUDENT_TYPE_SPONSORED => 'Sponsored',
        ];
    }

    /** @return array<string, string> */
    public static function leadsLabels(): array
    {
        return [
            self::LEAD_HOT => 'Hot',
            self::LEAD_WARM => 'Warm',
            self::LEAD_COLD => 'Cold',
        ];
    }

    /** @return array<string, string> */
    public static function triStateLabels(): array
    {
        return [
            self::TRI_YES => 'Yes',
            self::TRI_NO => 'No',
            self::TRI_NO_NEED => 'No need',
            self::EXTEND_ASK_LATER => 'Ask later',
        ];
    }

    public static function studentTypeLabel(string $value): string
    {
        return self::studentTypeLabels()[$value] ?? ucfirst(str_replace('_', ' ', $value));
    }

    public static function leadsLabel(?string $value): string
    {
        if ($value === null || $value === '') {
            return self::leadsLabels()[self::LEAD_HOT];
        }

        return self::leadsLabels()[$value] ?? ucfirst((string) $value);
    }

    public static function triStateLabel(?string $value): string
    {
        if ($value === null || $value === '') {
            return '—';
        }

        return self::triStateLabels()[$value] ?? ucfirst(str_replace('_', ' ', $value));
    }

    public static function checklistFieldLabel(string $field, ?string $studentType = null): string
    {
        return self::checklistFieldLabels($studentType)[$field] ?? ucfirst(str_replace('_', ' ', $field));
    }

    /**
     * Meta payload for the detail UI: ordered checklist fields with options.
     *
     * @return list<array{field: string, label: string, options: list<array{value: string, label: string}>}>
     */
    public static function checklistMeta(?string $studentType = null): array
    {
        $allowed = self::checklistAllowedValues();
        $labels = self::checklistFieldLabels($studentType);
        $tri = self::triStateLabels();
        $fields = self::checklistFieldsForStudentType($studentType);

        return collect($fields)->map(function (string $field) use ($allowed, $labels, $tri) {
            $options = collect($allowed[$field] ?? [])->map(fn (string $value) => [
                'value' => $value,
                'label' => $tri[$value] ?? ucfirst(str_replace('_', ' ', $value)),
            ])->values()->all();

            return [
                'field' => $field,
                'label' => $labels[$field] ?? $field,
                'options' => $options,
            ];
        })->values()->all();
    }
}
