<?php

namespace App\Support;

use App\Models\LanguageSchoolBranch;
use App\Models\LanguageSchoolCourse;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class CatalogDisplayOrder
{
    /** @var list<string> */
    private const SAUDI_COUNTRY_CODES = ['SA'];

    /** @var list<string> */
    private const SAUDI_COUNTRY_SLUGS = ['saudi-arabia'];

    /** @var list<string> */
    private const SAUDI_COUNTRY_NAMES = ['saudi arabia', 'kingdom of saudi arabia'];

    /** @var list<string> */
    private const UK_COUNTRY_CODES = ['GB', 'UK'];

    /** @var list<string> */
    private const UK_COUNTRY_SLUGS = ['united-kingdom', 'uk'];

    /** @var list<string> */
    private const UK_COUNTRY_NAMES = ['united kingdom', 'uk'];

    /** @var list<string> */
    private const UK_CITY_SLUGS = [
        'london',
        'west-london',
        'manchester',
        'birmingham',
        'liverpool',
        'leeds',
        'glasgow',
        'edinburgh',
        'bristol',
        'brighton',
        'bournemouth',
        'cambridge',
        'oxford',
        'reading',
        'southampton',
        'nottingham',
        'leicester',
        'newcastle-upon-tyne',
        'york',
        'bath',
        'exeter',
        'plymouth',
        'canterbury',
        'guildford',
        'cheltenham',
        'durham',
        'lancaster',
    ];

    /** @var list<string> */
    private const GENERAL_ENGLISH_SLUGS = ['general-english'];

    /** @var list<string> */
    private const GENERAL_ENGLISH_NAMES = ['general english'];

    /**
     * @param  Collection<int, mixed>  $items
     * @return Collection<int, mixed>
     */
    public function sortCountries(Collection $items): Collection
    {
        return $items->sort(fn ($left, $right) => $this->compareCountries($left, $right))->values();
    }

    /**
     * @param  Collection<int, mixed>  $items
     * @return Collection<int, mixed>
     */
    public function sortCities(Collection $items): Collection
    {
        return $items->sort(fn ($left, $right) => $this->compareCities($left, $right))->values();
    }

    /**
     * @param  Collection<int, mixed>  $items
     * @return Collection<int, mixed>
     */
    public function sortCategories(Collection $items): Collection
    {
        return $items->sort(fn ($left, $right) => $this->compareCategories($left, $right))->values();
    }

    /**
     * @param  Collection<int, LanguageSchoolBranch|array<string, mixed>>  $items
     * @return Collection<int, LanguageSchoolBranch|array<string, mixed>>
     */
    public function sortBranches(Collection $items): Collection
    {
        return $items->sort(fn ($left, $right) => $this->compareBranches($left, $right))->values();
    }

    /**
     * @param  Collection<int, LanguageSchoolCourse>  $items
     * @return Collection<int, LanguageSchoolCourse>
     */
    public function sortCourses(Collection $items): Collection
    {
        return $items->sort(fn ($left, $right) => $this->compareCourses($left, $right))->values();
    }

    /**
     * @param  Collection<int, mixed>  $items
     * @return Collection<int, mixed>
     */
    public function sortSchoolsByBranchPresence(Collection $items): Collection
    {
        return $items->sort(function ($left, $right) {
            $leftRank = $this->schoolBranchRank($left);
            $rightRank = $this->schoolBranchRank($right);
            $rankCompare = $this->compareRankArrays($leftRank, $rightRank);
            if ($rankCompare !== 0) {
                return $rankCompare;
            }

            return strnatcasecmp($this->label($left, ['name_en', 'name']), $this->label($right, ['name_en', 'name']));
        })->values();
    }

    public function compareCountries(mixed $left, mixed $right): int
    {
        $rankCompare = $this->compareRankArrays(
            $this->countryRank($this->countryContext($left)),
            $this->countryRank($this->countryContext($right)),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp($this->label($left, ['name', 'name_en']), $this->label($right, ['name', 'name_en']));
    }

    public function compareCities(mixed $left, mixed $right): int
    {
        $leftCountry = $this->countryContext($left);
        $rightCountry = $this->countryContext($right);

        $rankCompare = $this->compareRankArrays(
            $this->cityRank($this->cityContext($left), $leftCountry),
            $this->cityRank($this->cityContext($right), $rightCountry),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp($this->label($left, ['name']), $this->label($right, ['name']));
    }

    public function compareCategories(mixed $left, mixed $right): int
    {
        $rankCompare = $this->compareRankArrays(
            $this->categoryRank($this->categoryContext($left)),
            $this->categoryRank($this->categoryContext($right)),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp(
            $this->label($left, ['name_en', 'name']),
            $this->label($right, ['name_en', 'name']),
        );
    }

    public function compareBranches(mixed $left, mixed $right): int
    {
        $rankCompare = $this->compareRankArrays(
            $this->branchRank($left),
            $this->branchRank($right),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp($this->branchLabel($left), $this->branchLabel($right));
    }

    public function compareCourses(LanguageSchoolCourse $left, LanguageSchoolCourse $right): int
    {
        $rankCompare = $this->compareRankArrays(
            $this->courseRank($left),
            $this->courseRank($right),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp(
            (string) ($left->course_name_from_school ?: $left->course?->course_name_from_school ?: ''),
            (string) ($right->course_name_from_school ?: $right->course?->course_name_from_school ?: ''),
        );
    }

    /**
     * @param  array<string, mixed>  $left
     * @param  array<string, mixed>  $right
     * @param  Collection<int, LanguageSchoolBranch>  $branches
     */
    public function compareSchoolPayloads(array $left, array $right, Collection $branches): int
    {
        $rankCompare = $this->compareRankArrays(
            $this->bestBranchRankForSchool((int) ($left['id'] ?? 0), $branches),
            $this->bestBranchRankForSchool((int) ($right['id'] ?? 0), $branches),
        );
        if ($rankCompare !== 0) {
            return $rankCompare;
        }

        return strnatcasecmp((string) ($left['name'] ?? ''), (string) ($right['name'] ?? ''));
    }

    /**
     * @param  array<string, mixed>  $country
     * @return list<int>
     */
    private function countryRank(array $country): array
    {
        $displayOrder = (int) ($country['display_order'] ?? 9999);

        return [
            $this->isSaudiArabia($country) ? 0 : ($this->isUnitedKingdom($country) ? 1 : 2),
            $displayOrder,
        ];
    }

    /**
     * @param  array<string, mixed>  $city
     * @param  array<string, mixed>  $country
     * @return list<int>
     */
    private function cityRank(array $city, array $country): array
    {
        $countryRank = $this->countryRank($country);
        $citySlug = Str::slug((string) ($city['slug'] ?? $city['name'] ?? ''));
        $cityIndex = array_search($citySlug, self::UK_CITY_SLUGS, true);

        if ($this->isUnitedKingdom($country)) {
            return array_merge($countryRank, [
                $cityIndex === false ? 999 : $cityIndex,
                (int) ($city['display_order'] ?? 9999),
            ]);
        }

        return array_merge($countryRank, [
            999,
            (int) ($city['display_order'] ?? 9999),
        ]);
    }

    /**
     * @param  array<string, mixed>  $category
     * @return list<int>
     */
    private function categoryRank(array $category): array
    {
        $slug = Str::slug((string) ($category['slug'] ?? ''));
        $name = Str::lower(trim((string) ($category['name_en'] ?? $category['name'] ?? '')));

        $isGeneralEnglish = in_array($slug, self::GENERAL_ENGLISH_SLUGS, true)
            || in_array($name, self::GENERAL_ENGLISH_NAMES, true);

        return [$isGeneralEnglish ? 0 : 1];
    }

    /**
     * @return list<int>
     */
    private function branchRank(mixed $branch): array
    {
        if ($branch instanceof LanguageSchoolBranch) {
            $branch->loadMissing(['city.country']);

            return $this->cityRank(
                $this->cityContext($branch->city),
                $this->countryContext($branch->city?->country),
            );
        }

        $country = $this->countryContext($branch);
        $city = $this->cityContext($branch);

        return $this->cityRank($city, $country);
    }

    /**
     * @return list<int>
     */
    private function courseRank(LanguageSchoolCourse $course): array
    {
        $course->loadMissing(['branch.city.country', 'category']);

        $branchRank = $this->branchRank($course->branch);
        $categoryRank = $this->categoryRank($this->categoryContext($course->category));

        return array_merge($branchRank, $categoryRank, [(int) $course->id]);
    }

    /**
     * @return list<int>
     */
    private function schoolBranchRank(mixed $school): array
    {
        if (is_object($school) && method_exists($school, 'relationLoaded') && $school->relationLoaded('branches')) {
            $ranks = collect($school->branches)
                ->map(fn ($branch) => $this->branchRank($branch))
                ->all();

            if ($ranks === []) {
                return [1, 999, 9999];
            }

            usort($ranks, fn ($left, $right) => $this->compareRankArrays($left, $right));

            return $ranks[0];
        }

        return [1, 999, 9999];
    }

    /**
     * @param  Collection<int, LanguageSchoolBranch>  $branches
     * @return list<int>
     */
    private function bestBranchRankForSchool(int $schoolId, Collection $branches): array
    {
        $ranks = $branches
            ->where('school_id', $schoolId)
            ->map(fn (LanguageSchoolBranch $branch) => $this->branchRank($branch))
            ->all();

        if ($ranks === []) {
            return [1, 999, 9999];
        }

        usort($ranks, fn ($left, $right) => $this->compareRankArrays($left, $right));

        return $ranks[0];
    }

    /**
     * @param  array<string, mixed>  $country
     */
    private function isSaudiArabia(array $country): bool
    {
        $code = Str::upper(trim((string) ($country['country_code'] ?? $country['code'] ?? '')));
        if ($code !== '' && in_array($code, self::SAUDI_COUNTRY_CODES, true)) {
            return true;
        }

        $slug = Str::slug((string) ($country['slug'] ?? ''));
        if ($slug !== '' && in_array($slug, self::SAUDI_COUNTRY_SLUGS, true)) {
            return true;
        }

        $name = Str::lower(trim((string) ($country['name'] ?? $country['name_en'] ?? $country['country_name'] ?? '')));

        return $name !== '' && in_array($name, self::SAUDI_COUNTRY_NAMES, true);
    }

    /**
     * @param  array<string, mixed>  $country
     */
    private function isUnitedKingdom(array $country): bool
    {
        $code = Str::upper(trim((string) ($country['country_code'] ?? $country['code'] ?? '')));
        if ($code !== '' && in_array($code, self::UK_COUNTRY_CODES, true)) {
            return true;
        }

        $slug = Str::slug((string) ($country['slug'] ?? ''));
        if ($slug !== '' && in_array($slug, self::UK_COUNTRY_SLUGS, true)) {
            return true;
        }

        $name = Str::lower(trim((string) ($country['name'] ?? $country['name_en'] ?? $country['country_name'] ?? '')));

        return $name !== '' && in_array($name, self::UK_COUNTRY_NAMES, true);
    }

    /**
     * @return array<string, mixed>
     */
    private function countryContext(mixed $item): array
    {
        if ($item instanceof LanguageSchoolBranch) {
            return $this->countryContext($item->city?->country);
        }

        if (is_object($item) && isset($item->country)) {
            return $this->countryContext($item->country);
        }

        if (is_object($item)) {
            return [
                'name' => $item->name ?? $item->name_en ?? $item->country_name ?? null,
                'slug' => $item->slug ?? $item->country_slug ?? null,
                'country_code' => $item->country_code ?? null,
                'display_order' => $item->display_order ?? null,
            ];
        }

        if (is_array($item)) {
            if (isset($item['country_name']) || isset($item['country_code']) || isset($item['country_slug'])) {
                return [
                    'name' => $item['country_name'] ?? null,
                    'slug' => $item['country_slug'] ?? null,
                    'country_code' => $item['country_code'] ?? null,
                    'display_order' => $item['country_display_order'] ?? null,
                ];
            }

            return [
                'name' => $item['name'] ?? $item['name_en'] ?? null,
                'slug' => $item['slug'] ?? null,
                'country_code' => $item['country_code'] ?? null,
                'display_order' => $item['display_order'] ?? null,
            ];
        }

        return [
            'name' => $item['name'] ?? $item['name_en'] ?? $item['country_name'] ?? null,
            'slug' => $item['slug'] ?? $item['country_slug'] ?? null,
            'country_code' => $item['country_code'] ?? null,
            'display_order' => $item['display_order'] ?? null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function cityContext(mixed $item): array
    {
        if (is_object($item)) {
            return [
                'name' => $item->name ?? $item->city_name ?? null,
                'slug' => $item->slug ?? $item->city_slug ?? null,
                'display_order' => $item->display_order ?? null,
            ];
        }

        return [
            'name' => $item['name'] ?? $item['city_name'] ?? null,
            'slug' => $item['slug'] ?? $item['city_slug'] ?? null,
            'display_order' => $item['display_order'] ?? null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function categoryContext(mixed $item): array
    {
        if ($item === null) {
            return [];
        }

        if (is_object($item)) {
            return [
                'name' => $item->name_en ?? $item->name ?? null,
                'name_en' => $item->name_en ?? $item->name ?? null,
                'slug' => $item->slug ?? null,
            ];
        }

        return [
            'name' => $item['name'] ?? $item['name_en'] ?? null,
            'name_en' => $item['name_en'] ?? $item['name'] ?? null,
            'slug' => $item['slug'] ?? null,
        ];
    }

    /**
     * @param  list<int>  $left
     * @param  list<int>  $right
     */
    private function compareRankArrays(array $left, array $right): int
    {
        $length = max(count($left), count($right));

        for ($index = 0; $index < $length; $index++) {
            $leftValue = $left[$index] ?? 0;
            $rightValue = $right[$index] ?? 0;

            if ($leftValue === $rightValue) {
                continue;
            }

            return $leftValue <=> $rightValue;
        }

        return 0;
    }

    /**
     * @param  list<string>  $keys
     */
    private function label(mixed $item, array $keys): string
    {
        foreach ($keys as $key) {
            if (is_array($item) && ! empty($item[$key])) {
                return (string) $item[$key];
            }

            if (is_object($item) && ! empty($item->{$key})) {
                return (string) $item->{$key};
            }
        }

        return '';
    }

    private function branchLabel(mixed $branch): string
    {
        if ($branch instanceof LanguageSchoolBranch) {
            $school = $branch->school?->name_en ?? '';
            $city = $branch->city?->name ?? '';

            return trim("{$school} {$city}");
        }

        return $this->label($branch, ['name', 'school_name', 'city_name']);
    }
}
