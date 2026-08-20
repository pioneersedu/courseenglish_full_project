<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('agent_students', function (Blueprint $table) {
            if (! Schema::hasColumn('agent_students', 'birth_date')) {
                $table->date('birth_date')->nullable()->after('country');
            }
        });
    }

    public function down(): void
    {
        Schema::table('agent_students', function (Blueprint $table) {
            if (Schema::hasColumn('agent_students', 'birth_date')) {
                $table->dropColumn('birth_date');
            }
        });
    }
};
