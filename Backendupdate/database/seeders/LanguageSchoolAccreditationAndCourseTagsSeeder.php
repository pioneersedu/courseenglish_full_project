<?php

namespace Database\Seeders;

use App\Models\LanguageSchoolBranch;
use App\Models\LanguageSchoolCourse;
use App\Models\Tag;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class LanguageSchoolAccreditationAndCourseTagsSeeder extends Seeder
{
    /** @var list<array{name: string, ar_name: string, slug: string}> */
    private const DEFAULT_TAGS = [
        ['name' => 'Top rated', 'ar_name' => 'الأعلى تقييماً', 'slug' => 'top-rated'],
        ['name' => 'Most popular', 'ar_name' => 'الأكثر طلباً', 'slug' => 'most-popular'],
        ['name' => 'Best offer', 'ar_name' => 'أفضل عرض', 'slug' => 'best-offer'],
        ['name' => 'Best campus', 'ar_name' => 'أفضل حرم', 'slug' => 'best-campus'],
        ['name' => 'Best match', 'ar_name' => 'أفضل تطابق', 'slug' => 'best-match'],
    ];

    public function run(): void
    {
        $accreditationIds = $this->defaultAccreditationIds();
        $branchCount = $this->syncBranchAccreditations($accreditationIds);
        $tagIds = $this->ensureTags();
        $taggedCourses = $this->assignRandomTagsToUkCourses($tagIds, 20);

        $this->command?->info("Linked British Council and English UK to {$branchCount} branches.");
        $this->command?->info("Ensured ".count($tagIds).' course tags are available.');
        $this->command?->info("Assigned random tags to {$taggedCourses} UK courses.");
    }

    /** @return array{int, int} */
    private function defaultAccreditationIds(): array
    {
        $rows = DB::table('accreditations')
            ->where(function ($query) {
                $query->whereRaw('LOWER(name) = ?', ['british council'])
                    ->orWhereRaw('LOWER(name) = ?', ['english uk']);
            })
            ->get(['id', 'name']);

        if ($rows->count() !== 2) {
            throw new RuntimeException('Expected exactly 2 accreditations in DB: British Council and English UK.');
        }

        $britishCouncilId = (int) $rows->first(fn ($row) => strtolower((string) $row->name) === 'british council')?->id;
        $englishUkId = (int) $rows->first(fn ($row) => strtolower((string) $row->name) === 'english uk')?->id;

        if (! $britishCouncilId || ! $englishUkId) {
            throw new RuntimeException('Could not resolve British Council and English UK accreditation IDs.');
        }

        return [$britishCouncilId, $englishUkId];
    }

    /** @param array{int, int} $accreditationIds */
    private function syncBranchAccreditations(array $accreditationIds): int
    {
        $linked = 0;

        LanguageSchoolBranch::query()
            ->orderBy('id')
            ->each(function (LanguageSchoolBranch $branch) use ($accreditationIds, &$linked) {
                $branch->accreditations()->sync($accreditationIds);
                $linked++;
            });

        return $linked;
    }

    /** @return list<int> */
    private function ensureTags(): array
    {
        $existing = Tag::query()->orderBy('id')->pluck('id')->all();

        if ($existing !== []) {
            return array_map('intval', $existing);
        }

        foreach (self::DEFAULT_TAGS as $row) {
            Tag::query()->updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'ar_name' => $row['ar_name'],
                ],
            );
        }

        return Tag::query()->orderBy('id')->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    /** @param list<int> $tagIds */
    private function assignRandomTagsToUkCourses(array $tagIds, int $limit): int
    {
        if ($tagIds === []) {
            throw new RuntimeException('No course tags available to assign.');
        }

        $courses = LanguageSchoolCourse::query()
            ->where('is_active', 'yes')
            ->whereHas('branch.city.country', fn ($query) => $query->where('country_code', 'GB'))
            ->inRandomOrder()
            ->limit($limit)
            ->get();

        if ($courses->isEmpty()) {
            $this->command?->warn('No active UK courses found for tag assignment.');

            return 0;
        }

        $assigned = 0;

        foreach ($courses as $course) {
            $count = random_int(1, min(2, count($tagIds)));
            $picked = collect($tagIds)->shuffle()->take($count)->values()->all();
            $course->tags()->sync($picked);
            $assigned++;
        }

        return $assigned;
    }
}
