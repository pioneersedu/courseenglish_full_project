<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('language_school_pioneers_discounts', function (Blueprint $table) {
            $table->string('code', 64)->nullable()->after('id');
            $table->string('benefit_type', 32)->default('cash_discount')->after('discount_full_for');
            $table->boolean('is_repeatable')->default(false)->after('benefit_type');
            $table->string('linked_addon_code', 64)->nullable()->after('is_repeatable');
            $table->unsignedSmallInteger('sort_order')->default(0)->after('linked_addon_code');
        });

        Schema::create('booking_addon_services', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name');
            $table->string('ar_name')->nullable();
            $table->text('description')->nullable();
            $table->text('ar_description')->nullable();
            $table->decimal('price', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->boolean('show_on_institute_details')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('language_course_bookings', function (Blueprint $table) {
            $table->json('selected_addon_codes')->nullable()->after('supplement_ids');
            $table->decimal('addons_subtotal', 12, 2)->default(0)->after('pioneers_discount_total');
        });
    }

    public function down(): void
    {
        Schema::table('language_course_bookings', function (Blueprint $table) {
            $table->dropColumn(['selected_addon_codes', 'addons_subtotal']);
        });

        Schema::dropIfExists('booking_addon_services');

        Schema::table('language_school_pioneers_discounts', function (Blueprint $table) {
            $table->dropColumn([
                'code',
                'benefit_type',
                'is_repeatable',
                'linked_addon_code',
                'sort_order',
            ]);
        });
    }
};
