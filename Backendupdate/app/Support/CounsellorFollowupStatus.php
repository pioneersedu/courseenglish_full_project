<?php

namespace App\Support;

final class CounsellorFollowupStatus
{
    public const SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG = 'sent_quotes_ask_choose_pay_initial_fg';

    public const CONFIRM_BOOKING_PRICE_ACCOMMODATION = 'confirm_booking_price_accommodation';

    public const ASK_INITIAL_OR_FULL_PAY = 'ask_initial_or_full_pay';

    public const CONFIRM_INITIAL_PAY_TO_SCHOOL = 'confirm_initial_pay_to_school';

    public const ASK_TEAM_CONFIRMATION_OR_VISA = 'ask_team_confirmation_or_visa';

    public const ASK_GOT_VISA = 'ask_got_visa';

    public const ASK_FULL_PAY_OR_FINAL_FG = 'ask_full_pay_or_final_fg';

    public const ASK_STUDENT_FLIGHT_DETAILS = 'ask_student_flight_details';

    public const CONFIRM_FULL_PAY_TO_SCHOOL = 'confirm_full_pay_to_school';

    public const REQUEST_FINAL_ACCOMMODATION = 'request_final_accommodation';

    public const ARRANGE_PICKUP = 'arrange_pickup';

    public const ASK_STUDENT_STARTED = 'ask_student_started';

    public const PAY_TO_STUDENT = 'pay_to_student';

    public const ASK_WANT_TO_EXTEND = 'ask_want_to_extend';

    public const COMPLETED = 'completed';

    public const FINISHED_OR_STOPPED = 'finished_or_stopped';

    public const LOST_OR_CHANGED_AGENT = 'lost_or_changed_agent';

    /** Legacy values kept for remap / read compatibility. */
    public const LEGACY_GATHERING_INFORMATION = 'gathering_information';

    public const LEGACY_GET_OFFERS = 'get_offers';

    public const LEGACY_SENT_QUOTES_ASK_CHOOSE = 'sent_quotes_ask_choose';

    public const LEGACY_ASK_PAY_OR_INITIAL_FG = 'ask_pay_or_initial_fg';

    public const LEGACY_ASK_GOT_VISA_AND_FINALISE = 'ask_got_visa_and_finalise';

    /** Auto-driven CRM pipeline (self-funded order). */
    public const WORKFLOW = [
        self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
        self::CONFIRM_BOOKING_PRICE_ACCOMMODATION,
        self::ASK_INITIAL_OR_FULL_PAY,
        self::CONFIRM_INITIAL_PAY_TO_SCHOOL,
        self::ASK_TEAM_CONFIRMATION_OR_VISA,
        self::ASK_GOT_VISA,
        self::ASK_FULL_PAY_OR_FINAL_FG,
        self::ASK_STUDENT_FLIGHT_DETAILS,
        self::CONFIRM_FULL_PAY_TO_SCHOOL,
        self::REQUEST_FINAL_ACCOMMODATION,
        self::ARRANGE_PICKUP,
        self::ASK_STUDENT_STARTED,
        self::PAY_TO_STUDENT,
        self::ASK_WANT_TO_EXTEND,
        self::COMPLETED,
        self::FINISHED_OR_STOPPED,
        self::LOST_OR_CHANGED_AGENT,
    ];

    /** Sponsored: pickup, then Final FG, then flight + final accommodation. */
    public const WORKFLOW_SPONSORED = [
        self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
        self::CONFIRM_BOOKING_PRICE_ACCOMMODATION,
        self::ASK_INITIAL_OR_FULL_PAY,
        self::CONFIRM_INITIAL_PAY_TO_SCHOOL,
        self::ASK_TEAM_CONFIRMATION_OR_VISA,
        self::ASK_GOT_VISA,
        self::ARRANGE_PICKUP,
        self::ASK_FULL_PAY_OR_FINAL_FG,
        self::ASK_STUDENT_FLIGHT_DETAILS,
        self::CONFIRM_FULL_PAY_TO_SCHOOL,
        self::REQUEST_FINAL_ACCOMMODATION,
        self::ASK_STUDENT_STARTED,
        self::PAY_TO_STUDENT,
        self::ASK_WANT_TO_EXTEND,
        self::COMPLETED,
        self::FINISHED_OR_STOPPED,
        self::LOST_OR_CHANGED_AGENT,
    ];

    public const ALL = self::WORKFLOW;

    public const TERMINAL = [
        self::COMPLETED,
        self::FINISHED_OR_STOPPED,
        self::LOST_OR_CHANGED_AGENT,
    ];

    /** Statuses the counsellor may set manually. */
    public const MANUAL = [
        self::FINISHED_OR_STOPPED,
        self::LOST_OR_CHANGED_AGENT,
    ];

    /** Pipeline statuses driven only by checklist (not manually selectable). */
    public const AUTO_PIPELINE = [
        self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
        self::CONFIRM_BOOKING_PRICE_ACCOMMODATION,
        self::ASK_INITIAL_OR_FULL_PAY,
        self::CONFIRM_INITIAL_PAY_TO_SCHOOL,
        self::ASK_TEAM_CONFIRMATION_OR_VISA,
        self::ASK_GOT_VISA,
        self::ASK_FULL_PAY_OR_FINAL_FG,
        self::ASK_STUDENT_FLIGHT_DETAILS,
        self::CONFIRM_FULL_PAY_TO_SCHOOL,
        self::REQUEST_FINAL_ACCOMMODATION,
        self::ARRANGE_PICKUP,
        self::ASK_STUDENT_STARTED,
        self::PAY_TO_STUDENT,
        self::ASK_WANT_TO_EXTEND,
    ];

    /** @return list<string> */
    public static function workflow(?string $studentType = null): array
    {
        return $studentType === CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED
            ? self::WORKFLOW_SPONSORED
            : self::WORKFLOW;
    }

    /** @return array<string, string> */
    public static function labels(?string $studentType = null): array
    {
        $sponsored = $studentType === CounsellorFollowupEnums::STUDENT_TYPE_SPONSORED;

        $map = [
            self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG => 'Sent quotes - Ask choose',
            self::CONFIRM_BOOKING_PRICE_ACCOMMODATION => 'Confirm Price & Accommodation & Get Invoices',
            self::ASK_INITIAL_OR_FULL_PAY => $sponsored
                ? 'Ask Initial/Full FG'
                : 'Ask Initial/Full Pay',
            self::CONFIRM_INITIAL_PAY_TO_SCHOOL => $sponsored
                ? 'Confirm Initial FG paid to school?'
                : 'Confirm Initial Pay paid to school?',
            self::ASK_TEAM_CONFIRMATION_OR_VISA => 'Ask team for confirmation / visa letter',
            self::ASK_GOT_VISA => 'Ask Got Visa?',
            self::ASK_FULL_PAY_OR_FINAL_FG => $sponsored
                ? 'Ask for Final FG'
                : 'Ask for Full Pay',
            self::ASK_STUDENT_FLIGHT_DETAILS => 'Ask Student for Flight Details',
            self::CONFIRM_FULL_PAY_TO_SCHOOL => $sponsored
                ? 'Confirm Final FG paid to school?'
                : 'Confirm Full Pay paid to school?',
            self::REQUEST_FINAL_ACCOMMODATION => 'Request FINAL Accommodation details From Team',
            self::ARRANGE_PICKUP => 'Arrange Pickup',
            self::ASK_STUDENT_STARTED => 'Ask student started?',
            self::PAY_TO_STUDENT => 'Pay to student',
            self::ASK_WANT_TO_EXTEND => 'Ask want to extend?',
            self::COMPLETED => 'Completed',
            self::FINISHED_OR_STOPPED => 'Finished or stopped',
            self::LOST_OR_CHANGED_AGENT => 'Lost or changed agent',
        ];

        $ordered = [];
        foreach (self::workflow($studentType) as $status) {
            $ordered[$status] = $map[$status];
        }

        return $ordered;
    }

    public static function label(string $status, ?string $studentType = null): string
    {
        $normalized = self::normalize($status);

        return self::labels($studentType)[$normalized] ?? ucfirst(str_replace('_', ' ', $status));
    }

    public static function isValid(string $status): bool
    {
        return in_array(self::normalize($status), self::ALL, true);
    }

    public static function isTerminal(string $status): bool
    {
        return in_array(self::normalize($status), self::TERMINAL, true);
    }

    public static function isManual(string $status): bool
    {
        return in_array(self::normalize($status), self::MANUAL, true);
    }

    /** Map legacy status strings to current pipeline values. */
    public static function normalize(string $status): string
    {
        return match ($status) {
            self::LEGACY_GATHERING_INFORMATION,
            self::LEGACY_GET_OFFERS,
            self::LEGACY_SENT_QUOTES_ASK_CHOOSE,
            self::LEGACY_ASK_PAY_OR_INITIAL_FG => self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG,
            self::LEGACY_ASK_GOT_VISA_AND_FINALISE => self::ASK_GOT_VISA,
            default => $status,
        };
    }

    public static function defaultForNewStudent(): string
    {
        return self::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG;
    }
}
