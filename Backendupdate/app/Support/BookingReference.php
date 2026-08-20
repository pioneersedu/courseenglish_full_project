<?php

namespace App\Support;

use App\Models\LanguageCourseBooking;
use Illuminate\Support\Carbon;

final class BookingReference
{
    /** First sequence number of the day when no prior LCB-MMDD-YY#### exists. */
    public const SEQUENCE_START = 350;

    /**
     * Language course booking IDs: LCB-MMDD-YY####
     * Example: LCB-0802-260350, then LCB-0802-260351
     */
    public static function nextLanguageCourse(?Carbon $at = null): string
    {
        $at ??= now();
        $prefix = 'LCB-'.$at->format('md').'-'.$at->format('y');

        $last = LanguageCourseBooking::withTrashed()
            ->where('reference_no', 'like', $prefix.'%')
            ->orderByDesc('id')
            ->value('reference_no');

        $sequence = self::SEQUENCE_START;
        if (is_string($last) && preg_match('/^'.preg_quote($prefix, '/').'(\d+)$/', $last, $matches)) {
            $sequence = max(self::SEQUENCE_START, ((int) $matches[1]) + 1);
        }

        do {
            $candidate = $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            $exists = LanguageCourseBooking::withTrashed()
                ->where('reference_no', $candidate)
                ->exists();
            $sequence++;
        } while ($exists);

        return $candidate;
    }
}
