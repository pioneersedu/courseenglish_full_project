<?php

/**
 * One-off: assign course tags on live DB.
 *
 * - Best offer → top 10 courses by branch promotion discount
 * - Other tags → random 10 active courses each
 *
 * Usage: php tools/assign_course_tags.php
 */

use App\Models\LanguageSchoolCourse;
use App\Models\Tag;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$today = Carbon::today()->toDateString();

$tags = Tag::query()->orderBy('id')->get()->keyBy('slug');
$required = ['top-rated', 'most-popular', 'best-offer', 'best-campus', 'best-match'];

foreach ($required as $slug) {
    if (! $tags->has($slug)) {
        fwrite(STDERR, "Missing tag: {$slug}\n");
        exit(1);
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
    fwrite(STDERR, "No active courses found.\n");
    exit(1);
}

// Branch max discount % from active percentage promotions.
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

// Pick one representative course per highest-discount branch until we have 10.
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

// If fewer than 10 branches have promos, fill from remaining active courses by weekly_fee_1 asc (cheapest).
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

    $otherSlugs = ['top-rated', 'most-popular', 'best-campus', 'best-match'];
    $usedForSingleTags = $bestOfferCourseIds;

    foreach ($otherSlugs as $slug) {
        $pool = array_values(array_diff($activeCourseIds, []));
        shuffle($pool);
        $picked = array_slice($pool, 0, 10);
        $append($picked, (int) $tags[$slug]->id);
        $usedForSingleTags = array_merge($usedForSingleTags, $picked);
    }

    // De-duplicate exact pairs only (same course + same tag); allow multi-tag courses.
    $unique = [];
    foreach ($rows as $row) {
        $key = $row['language_school_course_id'].'-'.$row['tag_id'];
        $unique[$key] = $row;
    }

    DB::table('language_school_course_tag')->insert(array_values($unique));
});

echo "Assigned best-offer to ".count($bestOfferCourseIds)." courses:\n";
foreach ($bestOfferCourseIds as $id) {
    $course = LanguageSchoolCourse::with(['branch.school', 'branch.city'])->find($id);
    $discount = $branchDiscounts[$course->branch_id]->max_discount ?? 'n/a';
    echo "  #{$id} {$course->branch->school->name_en} / {$course->branch->city->name} / {$course->course_name_from_school} (discount: {$discount})\n";
}

echo "\nTag counts after assignment:\n";
foreach ($required as $slug) {
    $count = DB::table('language_school_course_tag')->where('tag_id', $tags[$slug]->id)->count();
    echo "  {$slug}: {$count}\n";
}

echo "\nTotal course-tag links: ".DB::table('language_school_course_tag')->count()."\n";
echo "Done.\n";
