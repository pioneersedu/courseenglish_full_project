<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class LanguageSchoolCatalogResetSeeder extends Seeder
{
    public function run(): void
    {
        Schema::disableForeignKeyConstraints();

        if (Schema::hasTable('booking_payment_events')) {
            DB::table('booking_payment_events')
                ->whereIn('booking_type', ['language_course', 'online_course', 'App\\Models\\LanguageCourseBooking', 'App\\Models\\OnlineCourseBooking'])
                ->delete();
        }

        if (Schema::hasTable('language_course_bookings')) {
            DB::table('language_course_bookings')->delete();
        }

        if (Schema::hasTable('online_course_bookings')) {
            DB::table('online_course_bookings')->delete();
        }

        if (Schema::hasTable('quotations')) {
            DB::table('quotations')
                ->whereNotNull('language_school_id')
                ->update([
                    'language_school_id' => null,
                    'course_id' => null,
                ]);
        }

        if (Schema::hasTable('language_course_wishlists')) {
            DB::table('language_course_wishlists')
                ->where('course_type', 'language_course')
                ->delete();
        }

        if (Schema::hasTable('language_course_compares')) {
            DB::table('language_course_compares')
                ->where('course_type', 'language_course')
                ->delete();
        }

        if (Schema::hasTable('language_school_course_tag')) {
            DB::table('language_school_course_tag')->delete();
        }

        if (Schema::hasTable('language_school_course_promotions')) {
            DB::table('language_school_course_promotions')->delete();
        }

        if (Schema::hasTable('language_school_branch_course_promotion_tiers')) {
            DB::table('language_school_branch_course_promotion_tiers')->delete();
        }

        if (Schema::hasTable('language_school_branch_course_promotions')) {
            DB::table('language_school_branch_course_promotions')->delete();
        }

        if (Schema::hasTable('language_school_accommodation_promotion_tiers')) {
            DB::table('language_school_accommodation_promotion_tiers')->delete();
        }

        if (Schema::hasTable('language_school_accommodation_promotions')) {
            DB::table('language_school_accommodation_promotions')->delete();
        }

        if (Schema::hasTable('language_school_courses')) {
            DB::table('language_school_courses')->delete();
        }

        if (Schema::hasTable('language_school_accommodations')) {
            DB::table('language_school_accommodations')->delete();
        }

        if (Schema::hasTable('language_school_pickups')) {
            DB::table('language_school_pickups')->delete();
        }

        if (Schema::hasTable('language_school_insurances')) {
            DB::table('language_school_insurances')->delete();
        }

        if (Schema::hasTable('language_course_summer_camp_details')) {
            DB::table('language_course_summer_camp_details')->delete();
        }

        if (Schema::hasTable('language_course_summer_camps')) {
            DB::table('language_course_summer_camps')->delete();
        }

        if (Schema::hasTable('language_course_training_courses')) {
            DB::table('language_course_training_courses')->delete();
        }

        if (Schema::hasTable('language_online_courses')) {
            DB::table('language_online_courses')->delete();
        }

        if (Schema::hasTable('accreditation_language_school_branch')) {
            DB::table('accreditation_language_school_branch')->delete();
        }

        if (Schema::hasTable('language_school_branches')) {
            DB::table('language_school_branches')->delete();
        }

        if (Schema::hasTable('language_schools')) {
            DB::table('language_schools')->delete();
        }

        Schema::enableForeignKeyConstraints();

        $this->command?->info('Language school catalog data cleared (lookups preserved).');
    }
}
