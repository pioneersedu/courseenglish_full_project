<?php

namespace Database\Seeders;

use App\Models\LanguageSchool;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LanguageSchoolSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('seeders/data/language_school_schools.json');
        $schools = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        foreach ($schools as $school) {
            LanguageSchool::updateOrCreate(
                ['slug' => Str::slug($school['name_en'])],
                [
                    'name_en' => $school['name_en'],
                    'name_ar' => $school['name_ar'] ?? null,
                    'logo_url' => null,
                    'has_online' => $school['has_online'] ?? 'no',
                    'status' => $school['status'] ?? 'active',
                ]
            );
        }

        $this->command?->info('Seeded '.count($schools).' language schools.');
    }
}
