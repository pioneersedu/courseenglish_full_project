<?php

namespace Database\Seeders;

use App\Support\AdminCacheFlush;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class LanguageSchoolCatalogRefreshSeeder extends Seeder
{
    public function run(): void
    {
        $this->backupSeedFiles();
        $this->ensureLookups();

        $this->call([
            LanguageSchoolCatalogResetSeeder::class,
            LanguageSchoolSeeder::class,
            LanguageSchoolBranchSeeder::class,
            LanguageSchoolCourseSeeder::class,
            LanguageSchoolCoursePromotionSeeder::class,
            LanguageSchoolAccommodationSeeder::class,
            BranchAndAccommodationPromotionSeeder::class,
            LanguageSchoolPickupSeeder::class,
            LanguageSchoolAccreditationAndCourseTagsSeeder::class,
            LanguageSchoolHomeOfferTagsSeeder::class,
        ]);

        foreach (AdminCacheFlush::flushAll() as $step) {
            $this->command?->info($step);
        }

        $this->command?->info('Language school catalog refresh complete.');
    }

    private function ensureLookups(): void
    {
        $this->call([
            CountrySeeder::class,
            CitySeeder::class,
            BathroomTypeSeeder::class,
            BedroomTypeSeeder::class,
            MealPlanSeeder::class,
            AccommodationTypeSeeder::class,
            LanguageCourseCategorySeeder::class,
        ]);

        foreach ([
            ['name' => 'british council', 'ar_name' => 'المجلس الثقافي البريطاني'],
            ['name' => 'English UK', 'ar_name' => 'إنجلش يو كي'],
        ] as $row) {
            DB::table('accreditations')->updateOrInsert(
                ['name' => $row['name']],
                [
                    'ar_name' => $row['ar_name'],
                    'logo' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }

    private function backupSeedFiles(): void
    {
        $dataDir = database_path('seeders/data');
        $stamp = now()->format('Y-m-d_His');
        $backupDir = $dataDir.'/backups/db-refresh-'.$stamp;

        File::ensureDirectoryExists($backupDir);

        foreach (File::glob($dataDir.'/language_school_*') as $path) {
            if (is_file($path)) {
                File::copy($path, $backupDir.'/'.basename($path));
            }
        }

        $this->command?->info("Backed up seed files to database/seeders/data/backups/db-refresh-{$stamp}");
    }
}
