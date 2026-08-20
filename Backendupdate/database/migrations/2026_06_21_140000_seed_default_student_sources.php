<?php

use Database\Seeders\StudentSourceSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('student_sources')) {
            return;
        }

        (new StudentSourceSeeder())->run();
    }

    public function down(): void
    {
        // Keep seeded sources; they may already be referenced by profiles.
    }
};
