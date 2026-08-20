<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('language_school_branch_course_promotions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('branch_id');
            $table->string('name')->nullable();
            $table->date('promo_from')->nullable();
            $table->date('promo_to')->nullable();
            $table->enum('discount_type', ['percentage', 'flat'])->default('percentage');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('branch_id', 'lsbcp_branch_fk')
                ->references('id')
                ->on('language_school_branches')
                ->cascadeOnDelete();
            $table->index(['branch_id', 'is_active'], 'lsbcp_branch_active_idx');
        });

        Schema::create('language_school_branch_course_promotion_tiers', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('promotion_id');
            $table->unsignedInteger('weeks_from');
            $table->unsignedInteger('weeks_to')->nullable();
            $table->decimal('value', 12, 2);
            $table->unsignedTinyInteger('sort_order')->default(1);
            $table->timestamps();

            $table->foreign('promotion_id', 'lsbcp_tier_promo_fk')
                ->references('id')
                ->on('language_school_branch_course_promotions')
                ->cascadeOnDelete();
            $table->unique(['promotion_id', 'weeks_from'], 'lsbcp_tier_promo_weeks_uq');
        });

        Schema::create('language_school_accommodation_promotions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('accommodation_id');
            $table->string('name')->nullable();
            $table->date('promo_from')->nullable();
            $table->date('promo_to')->nullable();
            $table->enum('discount_type', ['percentage', 'flat'])->default('percentage');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('accommodation_id', 'lsap_accom_fk')
                ->references('id')
                ->on('language_school_accommodations')
                ->cascadeOnDelete();
            $table->index(['accommodation_id', 'is_active'], 'lsap_accom_active_idx');
        });

        Schema::create('language_school_accommodation_promotion_tiers', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('promotion_id');
            $table->unsignedInteger('weeks_from');
            $table->unsignedInteger('weeks_to')->nullable();
            $table->decimal('value', 12, 2);
            $table->unsignedTinyInteger('sort_order')->default(1);
            $table->timestamps();

            $table->foreign('promotion_id', 'lsap_tier_promo_fk')
                ->references('id')
                ->on('language_school_accommodation_promotions')
                ->cascadeOnDelete();
            $table->unique(['promotion_id', 'weeks_from'], 'lsap_tier_promo_weeks_uq');
        });

        Schema::table('language_course_bookings', function (Blueprint $table) {
            $table->string('course_discount_type', 20)->nullable()->after('course_discount_percent');
            $table->decimal('accommodation_discount_percent', 5, 2)->default(0)->after('course_discount_amount');
            $table->string('accommodation_discount_type', 20)->nullable()->after('accommodation_discount_percent');
            $table->decimal('accommodation_discount_amount', 12, 2)->default(0)->after('accommodation_discount_type');
        });
    }

    public function down(): void
    {
        Schema::table('language_course_bookings', function (Blueprint $table) {
            $table->dropColumn([
                'course_discount_type',
                'accommodation_discount_percent',
                'accommodation_discount_type',
                'accommodation_discount_amount',
            ]);
        });

        Schema::dropIfExists('language_school_accommodation_promotion_tiers');
        Schema::dropIfExists('language_school_accommodation_promotions');
        Schema::dropIfExists('language_school_branch_course_promotion_tiers');
        Schema::dropIfExists('language_school_branch_course_promotions');
    }
};
