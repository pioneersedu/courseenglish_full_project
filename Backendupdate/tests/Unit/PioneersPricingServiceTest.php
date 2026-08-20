<?php

namespace Tests\Unit;

use App\Services\LanguageCourse\LanguageCoursePricingService;
use Database\Seeders\PioneersBenefitsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PioneersPricingServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_twenty_four_week_booking_applies_repeatable_sim_and_linked_addons(): void
    {
        $this->seed(PioneersBenefitsSeeder::class);

        $service = app(LanguageCoursePricingService::class);
        $tiers = app(\App\Support\PioneersBenefitCatalog::class)->pioneersTiersPayload('GBP', 'GB');
        $addons = app(\App\Support\PioneersBenefitCatalog::class)->addonServicesForPricing('GBP', 'GB');

        $result = $service->compute([
            'selectedCourse' => [
                'id' => 1,
                'material_books_fee' => 50,
                'material_books_prices' => ['GBP' => 50],
            ],
            'selectedCourseId' => 1,
            'weeks' => 24,
            'currency' => 'GBP',
            'pioneersDiscounts' => $tiers,
            'optionalAddonServices' => $addons,
            'selectedAddonCodes' => ['evisa', 'ielts'],
            'pickupTotal' => 80,
            'selectedPickup' => ['id' => 1, 'price' => 80, 'prices' => ['GBP' => 80]],
        ]);

        $this->assertSame(340.0, $result['pioneersCashTotal']);
        $this->assertSame(0.0, $result['addonsSubtotal']);
        $this->assertTrue($result['pickupWaived']);
        $this->assertGreaterThan(0, $result['pioneersWaiverTotal']);
        $pickupWaiver = collect($result['pioneersWaiverLines'])->firstWhere('freeFor', 'pickup');
        $this->assertNotNull($pickupWaiver);
        $this->assertSame(80.0, $pickupWaiver['total']);
        // Transportation stays as a cash discount even when airport pickup is free.
        $busLine = collect($result['pioneersCashLines'])->firstWhere('code', 'bus_transfer');
        $this->assertNotNull($busLine);
        $this->assertSame(30.0, (float) $busLine['total']);

        $materialFee = collect($result['oneTimeFees'])->firstWhere('key', 'material_books');
        $this->assertNotNull($materialFee);
        $this->assertTrue($materialFee['waived'] ?? false);

        $simLine = collect($result['pioneersCashLines'])->first(fn ($line) => str_contains(strtolower($line['label']), 'sim'));
        $this->assertNotNull($simLine);
        $this->assertSame(6, $simLine['multiplier']);
        $this->assertSame(90.0, $simLine['total']);
    }

    public function test_material_waiver_covers_weekly_materials_fee_label(): void
    {
        $this->seed(PioneersBenefitsSeeder::class);

        $service = app(LanguageCoursePricingService::class);
        $tiers = app(\App\Support\PioneersBenefitCatalog::class)->pioneersTiersPayload('GBP', 'GB');

        $result = $service->compute([
            'selectedCourse' => [
                'id' => 1,
                'material_books_fee' => 0,
                'mandatory_weekly_fee' => 5,
                'mandatory_weekly_fee_name' => 'Materials Fee',
                'mandatory_weekly_prices' => ['GBP' => 5],
            ],
            'selectedCourseId' => 1,
            'weeks' => 12,
            'currency' => 'GBP',
            'pioneersDiscounts' => $tiers,
        ]);

        $weeklyMaterial = collect($result['oneTimeFees'])->first(
            fn ($fee) => ($fee['key'] ?? '') === 'mandatory_weekly',
        );
        $this->assertNotNull($weeklyMaterial);
        $this->assertTrue($weeklyMaterial['waived'] ?? false);
        $this->assertSame(60.0, (float) ($weeklyMaterial['originalTotal'] ?? 0));

        $materialWaiver = collect($result['pioneersWaiverLines'])->firstWhere('freeFor', 'material_books');
        $this->assertNotNull($materialWaiver);
        $this->assertSame(60.0, (float) $materialWaiver['total']);
    }

    public function test_seasonal_supplement_overlap_counts_winter_weeks(): void
    {
        $service = app(LanguageCoursePricingService::class);

        // Start 31 Aug 2026 for 52 weeks overlaps Dec 20–26 for two booked weeks.
        $this->assertSame(
            2,
            $service->countOverlappingWeeks('2026-08-31', 52, '2026-12-20', '2026-12-26'),
        );

        $supplements = $service->getAccommodationSupplements([
            'min_age' => 16,
            'supplements' => [
                'winter' => [
                    'fee' => 50,
                    'prices' => ['GBP' => 50],
                    'start_date' => '2026-12-20',
                    'end_date' => '2026-12-26',
                    'per_week' => true,
                ],
            ],
        ], 52, '2026-08-31', 18, 'GBP');

        $this->assertCount(1, $supplements);
        $this->assertSame('winter', $supplements[0]['key']);
        $this->assertSame(2, $supplements[0]['weeks']);
        $this->assertSame(100.0, (float) $supplements[0]['total']);
    }

    public function test_short_booking_charges_selected_addons_without_tier_discount(): void
    {
        $this->seed(PioneersBenefitsSeeder::class);

        $service = app(LanguageCoursePricingService::class);
        $tiers = app(\App\Support\PioneersBenefitCatalog::class)->pioneersTiersPayload('GBP', 'GB');
        $addons = app(\App\Support\PioneersBenefitCatalog::class)->addonServicesForPricing('GBP', 'GB');

        $result = $service->compute([
            'selectedCourse' => ['id' => 1],
            'selectedCourseId' => 1,
            'weeks' => 2,
            'currency' => 'GBP',
            'pioneersDiscounts' => $tiers,
            'optionalAddonServices' => $addons,
            'selectedAddonCodes' => ['evisa', 'ielts'],
        ]);

        $this->assertSame(0.0, $result['pioneersCashTotal']);
        $this->assertSame(220.0, $result['addonsSubtotal']);
    }

    public function test_evisa_benefit_is_hidden_for_non_uk_branches(): void
    {
        $this->seed(PioneersBenefitsSeeder::class);

        $catalog = app(\App\Support\PioneersBenefitCatalog::class);
        $ukTiers = $catalog->pioneersTiersPayload('GBP', 'GB');
        $caTiers = $catalog->pioneersTiersPayload('CAD', 'CA');
        $ukAddons = $catalog->optionalAddonServicesPayload('GBP', 'GB');
        $caAddons = $catalog->optionalAddonServicesPayload('CAD', 'CA');

        $this->assertNotNull(collect($ukTiers)->firstWhere('code', 'evisa'));
        $this->assertNull(collect($caTiers)->firstWhere('code', 'evisa'));
        $this->assertNotNull(collect($ukAddons)->firstWhere('code', 'evisa'));
        $this->assertNull(collect($caAddons)->firstWhere('code', 'evisa'));
        $this->assertNotNull(collect($caTiers)->firstWhere('code', 'sim_card'));

        $this->assertSame(
            ['ielts'],
            $catalog->filterAddonCodesForCountry(['evisa', 'ielts'], 'CA'),
        );
    }

    public function test_pioneers_catalog_uses_branch_native_currency_for_price_maps(): void
    {
        $this->seed(PioneersBenefitsSeeder::class);

        $catalog = app(\App\Support\PioneersBenefitCatalog::class);
        $gbpTiers = $catalog->pioneersTiersPayload('GBP', 'GB');
        $cadTiers = $catalog->pioneersTiersPayload('CAD', 'CA');

        $gbpSim = collect($gbpTiers)->firstWhere('code', 'sim_card');
        $cadSim = collect($cadTiers)->firstWhere('code', 'sim_card');

        $this->assertSame(15.0, $gbpSim['discount_amount_prices']['GBP'] ?? null);
        $this->assertSame(15.0, $cadSim['discount_amount_prices']['CAD'] ?? null);
        $this->assertNotSame(
            $gbpSim['discount_amount_prices']['CAD'] ?? null,
            $cadSim['discount_amount_prices']['CAD'] ?? null,
        );
    }
}
