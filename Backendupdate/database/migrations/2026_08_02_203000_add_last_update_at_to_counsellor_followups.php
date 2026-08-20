<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->timestamp('last_update_at')->nullable()->after('notes');
            $table->index('last_update_at');
        });

        DB::table('counsellor_followups')
            ->whereNull('last_update_at')
            ->update([
                'last_update_at' => DB::raw('updated_at'),
            ]);
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->dropIndex(['last_update_at']);
            $table->dropColumn('last_update_at');
        });
    }
};
