<?php

namespace Database\Seeders;

use App\Models\LanguageSchoolBranch;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class LanguageSchoolBranchAccreditationResetSeeder extends Seeder
{
    public function run(): void
    {
        $keepIds = DB::table('accreditations')
            ->where(function ($query) {
                $query->whereRaw('LOWER(name) = ?', ['british council'])
                    ->orWhereRaw('LOWER(name) = ?', ['english uk']);
            })
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if (count($keepIds) !== 2) {
            throw new RuntimeException('Expected exactly 2 default accreditations: British Council and English UK.');
        }

        DB::table('accreditation_language_school_branch')->delete();

        $removed = DB::table('accreditations')
            ->whereNotIn('id', $keepIds)
            ->delete();

        $branches = LanguageSchoolBranch::query()->get();
        $linked = 0;

        foreach ($branches as $branch) {
            $branch->accreditations()->sync($keepIds);
            $linked++;
        }

        $this->command?->info("Removed {$removed} extra accreditations.");
        $this->command?->info("Linked British Council and English UK to {$linked} branches.");
    }
}
