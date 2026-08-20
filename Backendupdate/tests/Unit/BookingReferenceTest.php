<?php

namespace Tests\Unit;

use App\Support\BookingReference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class BookingReferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_language_course_reference_uses_mmdd_yy_sequence_format(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-08-02 12:00:00'));

        $first = BookingReference::nextLanguageCourse();
        $this->assertSame('LCB-0802-260350', $first);

        Carbon::setTestNow(Carbon::parse('2026-12-25 09:00:00'));
        $christmas = BookingReference::nextLanguageCourse();
        $this->assertSame('LCB-1225-260350', $christmas);

        Carbon::setTestNow();
    }
}
