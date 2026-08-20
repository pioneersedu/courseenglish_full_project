<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('language_school_courses', function (Blueprint $table) {
            $table->string('mandatory_weekly_fee_name')->nullable()->after('mandatory_additional_fee');
            $table->decimal('mandatory_weekly_fee', 10, 2)->nullable()->after('mandatory_weekly_fee_name');
            $table->date('weekly_start_date')->nullable()->after('mandatory_weekly_fee');
            $table->date('weekly_end_date')->nullable()->after('weekly_start_date');
            $table->unsignedSmallInteger('upto_max')->nullable()->after('weekly_end_date');
        });
    }

    public function down(): void
    {
        Schema::table('language_school_courses', function (Blueprint $table) {
            $table->dropColumn([
                'mandatory_weekly_fee_name',
                'mandatory_weekly_fee',
                'weekly_start_date',
                'weekly_end_date',
                'upto_max',
            ]);
        });
    }
};
