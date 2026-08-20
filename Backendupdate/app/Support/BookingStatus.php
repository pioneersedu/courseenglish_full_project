<?php

namespace App\Support;

final class BookingStatus
{
    public const PENDING = 'pending';

    public const CONFIRMED_WITH_STUDENT = 'confirmed_with_student';

    public const CONFIRMED_WITH_SCHOOL = 'confirmed_with_school';

    public const READY_FOR_PAYMENT = 'ready_for_payment';

    public const PAID = 'paid';

    public const COMPLETED = 'completed';

    public const REJECTED = 'rejected';

    public const CANCELLED = 'cancelled';

    /** @deprecated Legacy — use confirmed_with_student / confirmed_with_school */
    public const CONFIRMED = 'confirmed';

    /** Primary counsellor workflow statuses (shown in order). */
    public const WORKFLOW = [
        self::PENDING,
        self::CONFIRMED_WITH_STUDENT,
        self::CONFIRMED_WITH_SCHOOL,
        self::READY_FOR_PAYMENT,
        self::PAID,
        self::COMPLETED,
        self::REJECTED,
        self::CANCELLED,
    ];

    public const ALL = [
        self::PENDING,
        self::CONFIRMED_WITH_STUDENT,
        self::CONFIRMED_WITH_SCHOOL,
        self::READY_FOR_PAYMENT,
        self::PAID,
        self::COMPLETED,
        self::REJECTED,
        self::CANCELLED,
        self::CONFIRMED,
    ];

    /** Hidden from counselor / student / agent portal lists by default. */
    public const HIDDEN_FROM_PORTALS = [
        self::REJECTED,
        self::CANCELLED,
    ];

    /** Pipeline order for forward-only auto advances (higher = later). */
    public const PIPELINE_RANK = [
        self::PENDING => 0,
        self::CONFIRMED => 1,
        self::CONFIRMED_WITH_STUDENT => 1,
        self::CONFIRMED_WITH_SCHOOL => 2,
        self::READY_FOR_PAYMENT => 3,
        self::PAID => 4,
        self::COMPLETED => 5,
    ];

    public static function isHiddenFromPortals(string $status): bool
    {
        return in_array($status, self::HIDDEN_FROM_PORTALS, true);
    }

    public static function pipelineRank(string $status): int
    {
        return self::PIPELINE_RANK[$status] ?? -1;
    }

    /** Confirmed with student or any later pipeline status (not rejected/cancelled). */
    public static function isConfirmedOrFurther(string $status): bool
    {
        return self::pipelineRank($status) >= self::pipelineRank(self::CONFIRMED_WITH_STUDENT);
    }

    public static function isForwardAdvance(string $from, string $to): bool
    {
        $fromRank = self::pipelineRank($from);
        $toRank = self::pipelineRank($to);

        return $fromRank >= 0 && $toRank > $fromRank;
    }

    /** @return array<string, string> */
    public static function labels(): array
    {
        return [
            self::PENDING => 'Pending',
            self::CONFIRMED_WITH_STUDENT => 'Confirmed with student',
            self::CONFIRMED_WITH_SCHOOL => 'Confirmed with school',
            self::READY_FOR_PAYMENT => 'Ready for payment',
            self::PAID => 'Paid',
            self::COMPLETED => 'Completed',
            self::REJECTED => 'Rejected',
            self::CANCELLED => 'Cancelled',
            self::CONFIRMED => 'Confirmed (legacy)',
        ];
    }

    public static function label(string $status): string
    {
        return self::labels()[$status] ?? ucfirst(str_replace('_', ' ', $status));
    }
}
