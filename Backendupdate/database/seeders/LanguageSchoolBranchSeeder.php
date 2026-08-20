<?php

namespace Database\Seeders;

use App\Models\Accreditation;
use App\Models\LanguageSchool;
use App\Models\LanguageSchoolBranch;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class LanguageSchoolBranchSeeder extends Seeder
{
    /** @var array<string, bool> */
    private array $logoApplied = [];

    /** @var array<string, int> */
    private array $accreditationIds = [];

    public function run(): void
    {
        $rows = json_decode(
            file_get_contents(database_path('seeders/data/language_school_branches.json')),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        $seeded = 0;

        foreach ($rows as $row) {
            $school = LanguageSchool::query()
                ->where('slug', Str::slug($this->normalizeSchoolName($row['school_en'])))
                ->first();

            if (! $school) {
                throw new RuntimeException("Language school not found: {$row['school_en']}. Run LanguageSchoolSeeder first.");
            }

            $cityId = $this->resolveCityId($row['city'], $row['country']);
            $slug = Str::slug($school->name_en.'-'.$row['city']);
            $branchImages = $this->resolveBranchImages($row, $school, $row['city']);

            $branch = LanguageSchoolBranch::updateOrCreate(
                [
                    'school_id' => $school->id,
                    'city_id' => $cityId,
                    'slug' => $slug,
                ],
                [
                    'about_en' => $row['about_en'] ?: null,
                    'about_ar' => $row['about_ar'] ?: null,
                    'new_year_close_from' => $this->parseSheetDate($row['close_from'] ?? null),
                    'new_year_close_to' => $this->parseSheetDate($row['close_to'] ?? null),
                    'branch_images' => $branchImages ?: null,
                    'is_active' => ($row['is_active'] ?? 'yes') === 'no' ? 'no' : 'yes',
                ]
            );

            $this->applySchoolLogo($school, $row);
            $this->syncAccreditations($branch, $row['accreditations'] ?? []);

            $seeded++;
        }

        $this->command?->info("Seeded {$seeded} language school branches.");
    }

    /**
     * @return array{int, int}
     */
    private function defaultAccreditationIds(): array
    {
        static $ids = null;

        if ($ids !== null) {
            return $ids;
        }

        $britishCouncil = Accreditation::query()
            ->whereRaw('LOWER(name) = ?', ['british council'])
            ->first();

        $englishUk = Accreditation::query()
            ->whereRaw('LOWER(name) = ?', ['english uk'])
            ->first();

        if (! $britishCouncil || ! $englishUk) {
            throw new RuntimeException('Default accreditations not found. Ensure British Council and English UK exist before seeding branches.');
        }

        $ids = [(int) $britishCouncil->id, (int) $englishUk->id];

        return $ids;
    }

    private function syncDefaultAccreditations(LanguageSchoolBranch $branch): void
    {
        [$britishCouncilId, $englishUkId] = $this->defaultAccreditationIds();

        $branch->accreditations()->sync([$britishCouncilId, $englishUkId]);
    }

    /**
     * @param  list<string>  $names
     */
    private function syncAccreditations(LanguageSchoolBranch $branch, array $names): void
    {
        $ids = [];

        foreach ($names as $name) {
            $name = trim((string) $name);

            if ($name === '') {
                continue;
            }

            $ids[] = $this->resolveAccreditationId($name);
        }

        if ($ids === []) {
            $this->syncDefaultAccreditations($branch);

            return;
        }

        $branch->accreditations()->sync(array_values(array_unique($ids)));
    }

    private function resolveAccreditationId(string $name): int
    {
        $key = mb_strtolower($name);

        if (isset($this->accreditationIds[$key])) {
            return $this->accreditationIds[$key];
        }

        $accreditation = Accreditation::query()
            ->whereRaw('LOWER(name) = ?', [$key])
            ->first();

        if (! $accreditation) {
            $accreditation = Accreditation::query()->create([
                'name' => $name,
                'ar_name' => null,
            ]);
        }

        return $this->accreditationIds[$key] = (int) $accreditation->id;
    }

    private function applySchoolLogo(LanguageSchool $school, array $row): void
    {
        $key = (string) $school->id;

        if (isset($this->logoApplied[$key])) {
            return;
        }

        $logoPath = $this->resolveSchoolLogo($row['school_en'], $row['logo_hq_link'] ?? null, $school->slug);

        if ($logoPath) {
            $school->update(['logo_url' => $logoPath]);
        }

        $this->logoApplied[$key] = true;
    }

    /**
     * @return list<string>
     */
    private function resolveBranchImages(array $row, LanguageSchool $school, string $city): array
    {
        $slots = [
            'outside' => $row['outside_image'] ?? null,
            'any-1' => $row['any_1_image'] ?? null,
            'any-2' => $row['any_2_image'] ?? null,
            'any-3' => $row['any_3_image'] ?? null,
        ];

        $images = [];

        foreach ($slots as $role => $fallbackUrl) {
            $path = $this->resolveBranchImage($row['school_en'], $city, $role, $school->slug, $fallbackUrl);

            if ($path) {
                $images[] = $path;
            }
        }

        return array_values(array_unique($images));
    }

    private function resolveSchoolLogo(string $schoolName, ?string $fallbackUrl, string $schoolSlug): ?string
    {
        $local = $this->copyLocalAsset($schoolName, null, 'logo', $schoolSlug);

        if ($local) {
            return $local;
        }

        return $this->isValidRemoteUrl($fallbackUrl) ? $fallbackUrl : null;
    }

    private function resolveBranchImage(
        string $schoolName,
        string $city,
        string $role,
        string $schoolSlug,
        ?string $fallbackUrl
    ): ?string {
        $local = $this->copyLocalAsset($schoolName, $city, $role, $schoolSlug);

        if ($local) {
            return $local;
        }

        return $this->isValidRemoteUrl($fallbackUrl) ? $fallbackUrl : null;
    }

    private function copyLocalAsset(string $schoolName, ?string $city, string $role, string $schoolSlug): ?string
    {
        $source = $this->findLocalAsset($schoolName, $city, $role);

        if (! $source) {
            return null;
        }

        $extension = pathinfo($source, PATHINFO_EXTENSION) ?: 'webp';
        $relative = $city === null
            ? "schools/{$schoolSlug}/logo.{$extension}"
            : "schools/{$schoolSlug}/".Str::slug($city)."/{$role}.{$extension}";

        Storage::disk('public')->makeDirectory(dirname($relative));
        Storage::disk('public')->put($relative, file_get_contents($source));

        return $relative;
    }

    private function findLocalAsset(string $schoolName, ?string $city, string $role): ?string
    {
        $root = database_path('seeders/assets/school_images/'.$this->assetSchoolFolder($schoolName));

        if ($city === null) {
            $candidate = $root.'/logo.webp';

            return is_file($candidate) ? $candidate : null;
        }

        $filename = $role.'.webp';

        foreach ($this->assetCityFolderNames($city) as $cityFolder) {
            $candidate = $root.'/'.$cityFolder.'/'.$filename;

            if (is_file($candidate)) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function assetCityFolderNames(string $city): array
    {
        $city = trim($city);

        return match (strtolower($city)) {
            'bournemouth' => ['Bournemouth', 'Bournmouth'],
            'berkeley' => ['Berkeley', 'San Francisco Berkeley'],
            'san francisco berkeley' => ['San Francisco Berkeley', 'Berkeley'],
            'paris' => ['Paris', 'Pairs'],
            default => [$city],
        };
    }

    private function resolveCityId(string $cityName, string $countryCode): int
    {
        $countryCode = match (strtoupper(trim($countryCode))) {
            'UK' => 'GB',
            default => strtoupper(trim($countryCode)),
        };

        $cityName = $this->normalizeCityName(trim($cityName));

        $cityId = DB::table('cities')
            ->join('countries', 'countries.id', '=', 'cities.country_id')
            ->where('countries.country_code', $countryCode)
            ->where('cities.name', $cityName)
            ->value('cities.id');

        if (! $cityId) {
            throw new RuntimeException("City not found: {$cityName} ({$countryCode}). Run CountrySeeder and CitySeeder first.");
        }

        return (int) $cityId;
    }

    private function normalizeCityName(string $cityName): string
    {
        return match (strtolower($cityName)) {
            'bournmouth' => 'Bournemouth',
            'pairs' => 'Paris',
            default => $cityName,
        };
    }

    private function normalizeSchoolName(string $name): string
    {
        $normalized = preg_replace('/\s+/', ' ', trim($name));

        return match (strtolower($normalized)) {
            'bright school of english' => 'Bright School of English',
            'atlas language school' => 'Atlas Language School',
            'anglo continental' => 'Anglo Continental',
            'eurospeak language school' => 'Eurospeak Language School',
            'central language school' => 'Central Language School',
            default => $normalized,
        };
    }

    private function assetSchoolFolder(string $schoolName): string
    {
        return match ($this->normalizeSchoolName($schoolName)) {
            'Atlas Language School' => 'ATLAS Language School',
            'LILA* Language School' => 'LILA- Language School',
            default => $this->normalizeSchoolName($schoolName),
        };
    }

    private function parseSheetDate(?string $value): ?string
    {
        $value = trim((string) $value, " \t\n\r\0\x0B\"");

        if ($value === '') {
            return null;
        }

        $parts = explode('/', $value);

        if (count($parts) !== 3) {
            return null;
        }

        [$day, $month, $year] = $parts;
        $day = str_pad($day, 2, '0', STR_PAD_LEFT);
        $month = str_pad($month, 2, '0', STR_PAD_LEFT);

        if (strlen($year) === 2) {
            $year = '20'.$year;
        }

        try {
            return Carbon::createFromFormat('d/m/Y', "{$day}/{$month}/{$year}")->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }

    private function isValidRemoteUrl(?string $value): bool
    {
        if (! $value) {
            return false;
        }

        $value = trim($value);

        if (! Str::startsWith($value, ['http://', 'https://'])) {
            return false;
        }

        return ! in_array(strtolower($value), ['url expired', 'more image not found'], true);
    }
}
