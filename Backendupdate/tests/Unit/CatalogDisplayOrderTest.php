<?php

namespace Tests\Unit;

use App\Support\CatalogDisplayOrder;
use Tests\TestCase;

class CatalogDisplayOrderTest extends TestCase
{
    private CatalogDisplayOrder $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->order = new CatalogDisplayOrder();
    }

    public function test_saudi_arabia_countries_sort_first(): void
    {
        $sorted = $this->order->sortCountries(collect([
            ['name' => 'Ireland', 'slug' => 'ireland', 'country_code' => 'IE'],
            ['name' => 'United Kingdom', 'slug' => 'united-kingdom', 'country_code' => 'GB'],
            ['name' => 'Saudi Arabia', 'slug' => 'saudi-arabia', 'country_code' => 'SA'],
        ]))->values();

        $this->assertSame('Saudi Arabia', $sorted[0]['name']);
        $this->assertSame('United Kingdom', $sorted[1]['name']);
    }

    public function test_united_kingdom_sorts_before_other_non_saudi_countries(): void
    {
        $sorted = $this->order->sortCountries(collect([
            ['name' => 'Ireland', 'slug' => 'ireland', 'country_code' => 'IE'],
            ['name' => 'United Kingdom', 'slug' => 'united-kingdom', 'country_code' => 'GB'],
            ['name' => 'Malta', 'slug' => 'malta', 'country_code' => 'MT'],
        ]))->values();

        $this->assertSame('United Kingdom', $sorted[0]['name']);
    }

    public function test_london_sorts_before_other_uk_cities(): void
    {
        $sorted = $this->order->sortCities(collect([
            [
                'name' => 'Bournemouth',
                'slug' => 'bournemouth',
                'country_name' => 'United Kingdom',
                'country_code' => 'GB',
            ],
            [
                'name' => 'London',
                'slug' => 'london',
                'country_name' => 'United Kingdom',
                'country_code' => 'GB',
            ],
            [
                'name' => 'Dublin',
                'slug' => 'dublin',
                'country_name' => 'Ireland',
                'country_code' => 'IE',
            ],
        ]))->values();

        $this->assertSame('London', $sorted[0]['name']);
        $this->assertSame('Bournemouth', $sorted[1]['name']);
        $this->assertSame('Dublin', $sorted[2]['name']);
    }

    public function test_general_english_category_sorts_first(): void
    {
        $sorted = $this->order->sortCategories(collect([
            ['name_en' => 'IELTS Exam Preparation', 'slug' => 'ielts-exam-preparation'],
            ['name_en' => 'General English', 'slug' => 'general-english'],
            ['name_en' => 'Intensive English', 'slug' => 'intensive-english'],
        ]))->values();

        $this->assertSame('General English', $sorted[0]['name_en']);
    }
}
