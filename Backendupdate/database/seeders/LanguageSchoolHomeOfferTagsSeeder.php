<?php

namespace Database\Seeders;

use App\Models\LanguageSchoolCourse;
use App\Models\Tag;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Assigns home-page offer tags after catalog refresh (reset wipes language_school_course_tag).
 *
 * - Best offer → top 10 courses by branch promotion discount
 * - Other tags → 10 random active courses each
 */
class LanguageSchoolHomeOfferTagsSeeder extends Seeder
{
    public function run(): void
    {
        $today = Carbon::today()->toDateString();

        $tags = Tag::query()->orderBy('id')->get()->keyBy('slug');
        $required = ['top-rated', 'most-popular', 'best-offer', 'best-campus', 'best-match'];

        foreach ($required as $slug) {
            if (! $tags->has($slug)) {
                throw new RuntimeException("Missing tag: {$slug}");
            }
        }

        $activeCourseIds = LanguageSchoolCourse::query()
            ->where('is_active', 'yes')
            ->whereHas('branch', fn ($q) => $q->where('is_active', 'yes')
                ->whereHas('school', fn ($sq) => $sq->where('status', 'active')))
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($activeCourseIds === []) {
            $this->command?->warn('No active courses found for home offer tag assignment.');

            return;
        }

        $branchDiscounts = DB::table('language_school_branch_course_promotions as p')
            ->join('language_school_branch_course_promotion_tiers as t', 't.promotion_id', '=', 'p.id')
            ->join('language_school_branches as b', 'b.id', '=', 'p.branch_id')
            ->join('language_schools as s', 's.id', '=', 'b.school_id')
            ->where('p.is_active', 1)
            ->where('p.discount_type', 'percentage')
            ->where(function ($q) use ($today) {
                $q->whereNull('p.promo_from')->orWhereDate('p.promo_from', '<=', $today);
            })
            ->where(function ($q) use ($today) {
                $q->whereNull('p.promo_to')->orWhereDate('p.promo_to', '>=', $today);
            })
            ->where('b.is_active', 'yes')
            ->where('s.status', 'active')
            ->groupBy('b.id')
            ->selectRaw('b.id as branch_id, MAX(t.value) as max_discount')
            ->orderByDesc('max_discount')
            ->get()
            ->keyBy('branch_id');

        $bestOfferCourseIds = [];
        foreach ($branchDiscounts as $branchId => $row) {
            $courseId = LanguageSchoolCourse::query()
                ->where('branch_id', $branchId)
                ->where('is_active', 'yes')
                ->orderBy('id')
                ->value('id');

            if ($courseId) {
                $bestOfferCourseIds[] = (int) $courseId;
            }

            if (count($bestOfferCourseIds) >= 10) {
                break;
            }
        }

        if (count($bestOfferCourseIds) < 10) {
            $fallback = LanguageSchoolCourse::query()
                ->where('is_active', 'yes')
                ->whereNotIn('id', $bestOfferCourseIds)
                ->orderByRaw('COALESCE(weekly_fee_1, 999999) ASC')
                ->limit(10 - count($bestOfferCourseIds))
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();

            $bestOfferCourseIds = array_merge($bestOfferCourseIds, $fallback);
        }

        $bestOfferCourseIds = array_slice(array_values(array_unique($bestOfferCourseIds)), 0, 10);

        DB::transaction(function () use ($tags, $activeCourseIds, $bestOfferCourseIds) {
            DB::table('language_school_course_tag')->delete();

            $now = now();
            $rows = [];

            $append = function (array $courseIds, int $tagId) use (&$rows, $now) {
                foreach ($courseIds as $courseId) {
                    $rows[] = [
                        'language_school_course_id' => $courseId,
                        'tag_id' => $tagId,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            };

            $append($bestOfferCourseIds, (int) $tags['best-offer']->id);

            foreach (['top-rated', 'most-popular', 'best-campus', 'best-match'] as $slug) {
                $pool = array_values(array_diff($activeCourseIds, []));
                shuffle($pool);
                $append(array_slice($pool, 0, 10), (int) $tags[$slug]->id);
            }

            $unique = [];
            foreach ($rows as $row) {
                $key = $row['language_school_course_id'].'-'.$row['tag_id'];
                $unique[$key] = $row;
            }

            DB::table('language_school_course_tag')->insert(array_values($unique));
        });

        $this->command?->info('Assigned home offer tags to '.count($bestOfferCourseIds).' best-offer courses and 10 per other tag.');
    }
}
