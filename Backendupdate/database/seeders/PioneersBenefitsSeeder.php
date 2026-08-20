<?php

namespace Database\Seeders;

use App\Models\BookingAddonService;
use App\Models\LanguageSchoolPioneersDiscount;
use Illuminate\Database\Seeder;

class PioneersBenefitsSeeder extends Seeder
{
    public function run(): void
    {
        BookingAddonService::query()->updateOrCreate(
            ['code' => 'evisa'],
            [
                'name' => 'E-visa',
                'ar_name' => 'التأشيرة الإلكترونية',
                'description' => 'Electronic visa processing service',
                'ar_description' => 'خدمة التأشيرة الإلكترونية',
                'price' => 10,
                'is_active' => true,
                'show_on_institute_details' => true,
                'sort_order' => 1,
            ],
        );

        BookingAddonService::query()->updateOrCreate(
            ['code' => 'ielts'],
            [
                'name' => 'IELTS Exam Fees',
                'ar_name' => 'رسوم امتحان IELTS',
                'description' => 'IELTS examination registration fees',
                'ar_description' => 'رسوم تسجيل امتحان IELTS',
                'price' => 210,
                'is_active' => true,
                'show_on_institute_details' => true,
                'sort_order' => 2,
            ],
        );

        $tiers = [
            [
                'code' => 'evisa',
                'name' => 'Free E-visa',
                'ar_name' => 'تأشيرة إلكترونية مجانية',
                'weeks' => 4,
                'discount_amount' => 10,
                'discount_full_for' => null,
                'benefit_type' => 'cash_discount',
                'is_repeatable' => false,
                'linked_addon_code' => 'evisa',
                'sort_order' => 1,
            ],
            [
                'code' => 'sim_card',
                'name' => 'SIM Card',
                'ar_name' => 'شريحة SIM',
                'weeks' => 4,
                'discount_amount' => 15,
                'discount_full_for' => null,
                'benefit_type' => 'cash_discount',
                'is_repeatable' => true,
                'linked_addon_code' => null,
                'sort_order' => 2,
            ],
            [
                'code' => 'bus_transfer',
                'name' => 'Bus / Airport Transfer',
                'ar_name' => 'نقل الحافلة / المطار',
                'weeks' => 4,
                'discount_amount' => 30,
                'discount_full_for' => null,
                'benefit_type' => 'cash_discount',
                'is_repeatable' => false,
                'linked_addon_code' => null,
                'sort_order' => 3,
            ],
            [
                'code' => 'material_free',
                'name' => 'Free Material Fees',
                'ar_name' => 'رسوم المواد مجاناً',
                'weeks' => 12,
                'discount_amount' => null,
                'discount_full_for' => 'material_books',
                'benefit_type' => 'fee_waiver',
                'is_repeatable' => false,
                'linked_addon_code' => null,
                'sort_order' => 4,
            ],
            [
                'code' => 'pickup_free',
                'name' => 'Free Airport Pickup',
                'ar_name' => 'استقبال المطار مجاناً',
                'weeks' => 20,
                'discount_amount' => null,
                'discount_full_for' => 'pickup',
                'benefit_type' => 'fee_waiver',
                'is_repeatable' => false,
                'linked_addon_code' => null,
                'sort_order' => 5,
            ],
            [
                'code' => 'ielts_free',
                'name' => 'Free IELTS Exam Fees',
                'ar_name' => 'رسوم IELTS مجاناً',
                'weeks' => 24,
                'discount_amount' => 210,
                'discount_full_for' => null,
                'benefit_type' => 'cash_discount',
                'is_repeatable' => false,
                'linked_addon_code' => 'ielts',
                'sort_order' => 6,
            ],
        ];

        foreach ($tiers as $tier) {
            LanguageSchoolPioneersDiscount::query()->updateOrCreate(
                ['code' => $tier['code']],
                array_merge($tier, ['is_active' => true]),
            );
        }
    }
}
