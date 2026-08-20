<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'referral_joined_at')) {
            Schema::table('users', function (Blueprint $table) {
                $table->timestamp('referral_joined_at')->nullable()->after('referral_commission_total');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'referral_joined_at')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('referral_joined_at');
            });
        }
    }
};
