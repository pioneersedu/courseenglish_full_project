<?php

namespace Database\Seeders;

use App\Models\StudentSource;
use Illuminate\Database\Seeder;

class StudentSourceSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            [
                'code' => StudentSource::CODE_PLATFORM,
                'name' => 'Platform',
                'name_ar' => 'المنصة',
                'commission_percent' => 0,
                'category' => StudentSource::CATEGORY_ORGANIC,
                'is_selectable' => false,
                'sort_order' => 10,
            ],
            [
                'code' => StudentSource::CODE_ONLINE,
                'name' => 'Online signup',
                'name_ar' => 'تسجيل عبر الإنترنت',
                'commission_percent' => 0,
                'category' => StudentSource::CATEGORY_ORGANIC,
                'is_selectable' => false,
                'sort_order' => 20,
            ],
            [
                'code' => StudentSource::CODE_PLATFORM_STUDENTS,
                'name' => 'Platform students',
                'name_ar' => 'طلاب المنصة',
                'commission_percent' => 0,
                'category' => StudentSource::CATEGORY_ORGANIC,
                'is_selectable' => false,
                'sort_order' => 30,
            ],
            [
                'code' => StudentSource::CODE_PLATFORM_AGENTS,
                'name' => 'Test Agent',
                'name_ar' => 'وكيل تجريبي',
                'commission_percent' => 5,
                'category' => StudentSource::CATEGORY_PARTNER,
                'is_selectable' => true,
                'sort_order' => 40,
            ],
            [
                'code' => StudentSource::CODE_PLATFORM_STUDENTS_AGENTS,
                'name' => 'Test Student',
                'name_ar' => 'طالب تجريبي',
                'commission_percent' => 5,
                'category' => StudentSource::CATEGORY_PARTNER,
                'is_selectable' => true,
                'sort_order' => 50,
            ],
            [
                'code' => StudentSource::CODE_MAIN_AGENTS,
                'name' => 'Badr',
                'name_ar' => 'بدر',
                'commission_percent' => 10,
                'category' => StudentSource::CATEGORY_PARTNER,
                'is_selectable' => true,
                'sort_order' => 60,
            ],
            [
                'code' => StudentSource::CODE_COUNSELLOR_CREATED,
                'name' => 'Counsellor created',
                'name_ar' => 'أنشأه المستشار',
                'commission_percent' => 0,
                'category' => StudentSource::CATEGORY_STAFF,
                'is_selectable' => true,
                'sort_order' => 70,
            ],
        ];

        foreach ($rows as $row) {
            StudentSource::query()->updateOrCreate(
                ['code' => $row['code']],
                $row + ['is_active' => true],
            );
        }
    }
}
