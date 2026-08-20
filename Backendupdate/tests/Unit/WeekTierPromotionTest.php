<?php

namespace Tests\Unit;

use App\Services\LanguageCourse\LanguageCoursePricingService;
use App\Support\WeekTierPromotion;
use Tests\TestCase;

class WeekTierPromotionTest extends TestCase
{
    public function test_tiers_from_cats_derive_boundaries_like_lsi_example(): void
    {
        $tiers = WeekTierPromotion::tiersFromCatsAndValues([1, 11], [10, 20]);

        $this->assertSame([
            [
                'weeks_from' => 1,
                'weeks_to' => 10,
                'value' => 10.0,
                'sort_order' => 1,
            ],
            [
                'weeks_from' => 11,
                'weeks_to' => null,
                'value' => 20.0,
                'sort_order' => 2,
            ],
        ], $tiers);
    }

    public function test_pick_tier_matches_week_ranges(): void
    {
        $tiers = WeekTierPromotion::tiersFromCatsAndValues([1, 11], [10, 20]);

        $this->assertSame(10.0, WeekTierPromotion::pickTier($tiers, 1)['value']);
        $this->assertSame(10.0, WeekTierPromotion::pickTier($tiers, 10)['value']);
        $this->assertSame(20.0, WeekTierPromotion::pickTier($tiers, 11)['value']);
        $this->assertSame(20.0, WeekTierPromotion::pickTier($tiers, 24)['value']);
    }

    public function test_compute_amount_supports_percentage_and_flat(): void
    {
        $this->assertSame(100.0, WeekTierPromotion::computeAmount(1000, 'percentage', 10));
        $this->assertSame(50.0, WeekTierPromotion::computeAmount(1000, 'flat', 50));
        $this->assertSame(100.0, WeekTierPromotion::computeAmount(100, 'flat', 150));
    }

    public function test_pricing_service_applies_branch_course_and_accommodation_week_tiers(): void
    {
        $service = app(LanguageCoursePricingService::class);

        $branchPromo = [
            'discount_type' => 'percentage',
            'tiers' => WeekTierPromotion::tiersFromCatsAndValues([1, 11], [10, 20]),
        ];
        $accPromo = [
            'discount_type' => 'percentage',
            'tiers' => WeekTierPromotion::tiersFromCatsAndValues([1, 11], [5, 15]),
        ];

        $short = $service->compute([
            'selectedCourse' => [
                'id' => 1,
                'week_tiers' => [
                    ['from_weeks' => 1, 'to_weeks' => null, 'fee' => 100, 'prices' => ['GBP' => 100]],
                ],
            ],
            'selectedCourseId' => 1,
            'selectedAccommodation' => [
                'id' => 9,
                'fee_per_week' => 50,
                'fee_per_week_prices' => ['GBP' => 50],
            ],
            'weeks' => 10,
            'currency' => 'GBP',
            'branchCoursePromotion' => $branchPromo,
            'accommodationPromotion' => $accPromo,
            'pioneersDiscounts' => [],
        ]);

        // Course: 100*10=1000 → 10% = 100
        $this->assertSame(10.0, $short['courseDiscountPercent']);
        $this->assertSame(100.0, $short['courseDiscountAmount']);
        // Acc: 50*10=500 → 5% = 25
        $this->assertSame(5.0, $short['accommodationDiscountPercent']);
        $this->assertSame(25.0, $short['accommodationDiscountAmount']);
        // subtotal uses discounted acc (475) + course 1000 = 1475; total subtracts course discount 100
        $this->assertSame(1475.0, $short['subtotal']);
        $this->assertSame(1375.0, $short['total']);

        $long = $service->compute([
            'selectedCourse' => [
                'id' => 1,
                'week_tiers' => [
                    ['from_weeks' => 1, 'to_weeks' => null, 'fee' => 100, 'prices' => ['GBP' => 100]],
                ],
            ],
            'selectedCourseId' => 1,
            'selectedAccommodation' => [
                'id' => 9,
                'fee_per_week' => 50,
                'fee_per_week_prices' => ['GBP' => 50],
            ],
            'weeks' => 12,
            'currency' => 'GBP',
            'branchCoursePromotion' => $branchPromo,
            'accommodationPromotion' => $accPromo,
            'pioneersDiscounts' => [],
        ]);

        // Course: 1200 → 20% = 240; Acc: 600 → 15% = 90
        $this->assertSame(20.0, $long['courseDiscountPercent']);
        $this->assertSame(240.0, $long['courseDiscountAmount']);
        $this->assertSame(15.0, $long['accommodationDiscountPercent']);
        $this->assertSame(90.0, $long['accommodationDiscountAmount']);
    }

    public function test_pricing_service_applies_flat_course_discount(): void
    {
        $service = app(LanguageCoursePricingService::class);

        $result = $service->compute([
            'selectedCourse' => [
                'id' => 1,
                'week_tiers' => [
                    ['from_weeks' => 1, 'to_weeks' => null, 'fee' => 100, 'prices' => ['GBP' => 100]],
                ],
            ],
            'selectedCourseId' => 1,
            'weeks' => 4,
            'currency' => 'GBP',
            'branchCoursePromotion' => [
                'discount_type' => 'flat',
                'tiers' => [['weeks_from' => 1, 'weeks_to' => null, 'value' => 75]],
            ],
            'pioneersDiscounts' => [],
        ]);

        $this->assertSame('flat', $result['courseDiscountType']);
        $this->assertSame(0.0, $result['courseDiscountPercent']);
        $this->assertSame(75.0, $result['courseDiscountAmount']);
        $this->assertSame(325.0, $result['total']);
    }
}
