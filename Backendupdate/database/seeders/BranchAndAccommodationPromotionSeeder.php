<?php

namespace Database\Seeders;

use App\Models\LanguageSchoolAccommodation;
use App\Models\LanguageSchoolAccommodationPromotion;
use App\Models\LanguageSchoolBranchCoursePromotion;
use App\Support\WeekTierPromotion;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class BranchAndAccommodationPromotionSeeder extends Seeder
{
    /** @var array<string, int> */
    private array $branchMap = [];

    public function run(): void
    {
        $path = database_path('seeders/data/branch_and_accommodation_promotions.json');
        if (! is_file($path)) {
            $this->command?->warn('No branch_and_accommodation_promotions.json found — skipped.');

            return;
        }

        $this->branchMap = $this->buildBranchMap();

        $rows = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $courseSeeded = 0;
        $accSeeded = 0;

        foreach ($rows as $row) {
            $branchId = $this->resolveBranchId(
                (string) ($row['school_name_en'] ?? $row['school_en'] ?? ''),
                (string) ($row['branch'] ?? $row['city'] ?? ''),
                (string) ($row['country'] ?? ''),
            );

            if ($this->hasCoursePromoBlock($row)) {
                $this->upsertBranchCoursePromotion($branchId, $row);
                $courseSeeded++;
            }

            if ($this->hasAccommodationPromoBlock($row)) {
                $this->upsertAccommodationPromotion($branchId, $row);
                $accSeeded++;
            }
        }

        $this->command?->info("Seeded {$courseSeeded} branch course promotions and {$accSeeded} accommodation promotions.");
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function hasCoursePromoBlock(array $row): bool
    {
        return ($row['cp_name'] ?? null)
            || ($row['cp1'] ?? null) !== null && ($row['cp1'] ?? '') !== ''
            || ! empty($row['course_promo']['tiers'] ?? null);
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function hasAccommodationPromoBlock(array $row): bool
    {
        $name = trim((string) ($row['name_of_acc'] ?? ''));

        return $name !== '' && (
            ($row['ap_name'] ?? null)
            || (($row['ap1'] ?? null) !== null && ($row['ap1'] ?? '') !== '')
            || ! empty($row['accommodation_promo']['tiers'] ?? null)
        );
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function upsertBranchCoursePromotion(int $branchId, array $row): void
    {
        $tiers = $this->resolveTiers(
            $row['course_promo']['tiers'] ?? null,
            [
                $row['cp_cat1'] ?? null,
                $row['cp_cat2'] ?? null,
                $row['cp_cat3'] ?? null,
            ],
            [
                $row['cp1'] ?? null,
                $row['cp2'] ?? null,
                $row['cp3'] ?? null,
            ],
        );

        if ($tiers === []) {
            return;
        }

        $promo = LanguageSchoolBranchCoursePromotion::query()->updateOrCreate(
            [
                'branch_id' => $branchId,
                'name' => $row['cp_name'] ?? ($row['course_promo']['name'] ?? 'Branch course promotion'),
            ],
            [
                'promo_from' => $this->parseSheetDate($row['cp_from'] ?? ($row['course_promo']['promo_from'] ?? null)),
                'promo_to' => $this->parseSheetDate($row['cp_to'] ?? ($row['course_promo']['promo_to'] ?? null)),
                'discount_type' => WeekTierPromotion::normalizeDiscountType(
                    $row['cp_type'] ?? ($row['course_promo']['discount_type'] ?? 'percentage')
                ),
                'is_active' => true,
            ],
        );

        $promo->tiers()->delete();
        foreach ($tiers as $tier) {
            $promo->tiers()->create($tier);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function upsertAccommodationPromotion(int $branchId, array $row): void
    {
        $accName = trim((string) ($row['name_of_acc'] ?? ''));
        $accommodations = LanguageSchoolAccommodation::query()
            ->where('branch_id', $branchId)
            ->where(function ($q) use ($accName) {
                $q->where('name', $accName)->orWhere('name_ar', $accName);
            })
            ->get();

        if ($accommodations->isEmpty()) {
            $this->command?->warn("Accommodation not found for branch {$branchId}: {$accName}");

            return;
        }

        $tiers = $this->resolveTiers(
            $row['accommodation_promo']['tiers'] ?? null,
            [
                $row['ap_cat1'] ?? null,
                $row['ap_cat2'] ?? null,
                $row['ap_cat3'] ?? null,
            ],
            [
                $row['ap1'] ?? null,
                $row['ap2'] ?? null,
                $row['ap3'] ?? null,
            ],
        );

        if ($tiers === []) {
            return;
        }

        $promoName = $row['ap_name'] ?? ($row['accommodation_promo']['name'] ?? 'Accommodation promotion');
        $promoFrom = $this->parseSheetDate($row['ap_from'] ?? ($row['accommodation_promo']['promo_from'] ?? null));
        $promoTo = $this->parseSheetDate($row['ap_to'] ?? ($row['accommodation_promo']['promo_to'] ?? null));
        $discountType = WeekTierPromotion::normalizeDiscountType(
            $row['ap_type'] ?? ($row['accommodation_promo']['discount_type'] ?? 'percentage')
        );

        foreach ($accommodations as $accommodation) {
            $promo = LanguageSchoolAccommodationPromotion::query()->updateOrCreate(
                [
                    'accommodation_id' => $accommodation->id,
                    'name' => $promoName,
                ],
                [
                    'promo_from' => $promoFrom,
                    'promo_to' => $promoTo,
                    'discount_type' => $discountType,
                    'is_active' => true,
                ],
            );

            $promo->tiers()->delete();
            foreach ($tiers as $tier) {
                $promo->tiers()->create($tier);
            }
        }
    }

    /**
     * @param  list<array<string, mixed>>|null  $prebuilt
     * @param  list<mixed>  $cats
     * @param  list<mixed>  $values
     * @return list<array{weeks_from:int, weeks_to:int|null, value:float, sort_order:int}>
     */
    private function resolveTiers(?array $prebuilt, array $cats, array $values): array
    {
        if (is_array($prebuilt) && $prebuilt !== []) {
            return array_values(array_map(function (array $tier, int $index) {
                return [
                    'weeks_from' => (int) ($tier['weeks_from'] ?? 1),
                    'weeks_to' => array_key_exists('weeks_to', $tier) && $tier['weeks_to'] !== null
                        ? (int) $tier['weeks_to']
                        : null,
                    'value' => (float) ($tier['value'] ?? 0),
                    'sort_order' => (int) ($tier['sort_order'] ?? ($index + 1)),
                ];
            }, $prebuilt, array_keys($prebuilt)));
        }

        return WeekTierPromotion::tiersFromCatsAndValues($cats, $values);
    }

    /**
     * @return array<string, int>
     */
    private function buildBranchMap(): array
    {
        $map = [];

        $rows = DB::table('language_school_branches as b')
            ->join('language_schools as s', 's.id', '=', 'b.school_id')
            ->join('cities as c', 'c.id', '=', 'b.city_id')
            ->join('countries as co', 'co.id', '=', 'c.country_id')
            ->select(
                'b.id as branch_id',
                's.slug as school_slug',
                's.name_en as school_name',
                'c.name as city_name',
                'co.country_code',
                'co.name as country_name',
            )
            ->get();

        foreach ($rows as $row) {
            $map[$this->branchKey($row->school_slug, $row->city_name, $row->country_code)] = (int) $row->branch_id;
            $map[$this->branchKey(Str::slug($row->school_name), $row->city_name, $row->country_code)] = (int) $row->branch_id;
        }

        return $map;
    }

    private function resolveBranchId(string $schoolName, string $cityName, string $countryCode): int
    {
        $schoolSlug = Str::slug($this->normalizeSchoolName($schoolName));
        $cityName = trim($cityName);
        $cityName = $cityName === 'Pairs' ? 'Paris' : $cityName;
        $countryCode = match (strtoupper(trim($countryCode))) {
            'UK', 'UNITED KINGDOM' => 'GB',
            default => strtoupper(trim($countryCode)),
        };

        $key = $this->branchKey($schoolSlug, $cityName, $countryCode);
        $branchId = $this->branchMap[$key] ?? null;

        if (! $branchId) {
            throw new RuntimeException("Branch not found: {$schoolName} / {$cityName} / {$countryCode}.");
        }

        return $branchId;
    }

    private function branchKey(string $schoolSlug, string $cityName, string $countryCode): string
    {
        return strtolower($schoolSlug . '|' . trim($cityName) . '|' . strtoupper($countryCode));
    }

    private function normalizeSchoolName(string $name): string
    {
        $normalized = preg_replace('/\s+/', ' ', trim($name));

        return match (strtolower($normalized)) {
            'bright school of english' => 'Bright School Of English',
            'atlas language school' => 'Atlas Language School',
            'anglo continental' => 'Anglo Continental',
            'eurospeak language school' => 'Eurospeak Language School',
            'central language school' => 'Central Language School',
            'lsi', 'lsi uk' => 'LSI',
            default => $normalized,
        };
    }

    private function parseSheetDate(mixed $value): ?string
    {
        $value = trim((string) $value, " \t\n\r\0\x0B\"");
        if ($value === '') {
            return null;
        }

        foreach (['d/m/Y', 'Y-m-d', 'm/d/Y'] as $format) {
            try {
                return Carbon::createFromFormat($format, $value)->format('Y-m-d');
            } catch (\Throwable) {
                // try next
            }
        }

        try {
            return Carbon::parse($value)->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }
}
