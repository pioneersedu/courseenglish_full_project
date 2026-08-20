<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            if (! Schema::hasColumn('counsellor_followups', 'want_to_extend')) {
                $table->string('want_to_extend', 16)->nullable()->after('paid_to_student');
            }
        });
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            if (Schema::hasColumn('counsellor_followups', 'want_to_extend')) {
                $table->dropColumn('want_to_extend');
            }
        });
    }
};
