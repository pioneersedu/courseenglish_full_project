<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->string('leads', 16)->default('hot')->after('student_type');
        });
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->dropColumn('leads');
        });
    }
};
