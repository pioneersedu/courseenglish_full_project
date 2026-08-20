<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('student_sources', function (Blueprint $table) {
            $table->id();
            $table->string('code', 64)->unique();
            $table->string('name');
            $table->string('name_ar')->nullable();
            $table->decimal('commission_percent', 5, 2)->default(0);
            $table->string('category', 32)->default('organic');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_selectable')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->json('meta')->nullable();
            $table->timestamps();

            $table->index(['is_active', 'sort_order']);
            $table->index('category');
        });

        Schema::table('user_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('user_profiles', 'student_source_id')) {
                $table->foreignId('student_source_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('student_sources')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('user_profiles', 'student_source_set_at')) {
                $table->timestamp('student_source_set_at')->nullable()->after('student_source_id');
            }
            if (! Schema::hasColumn('user_profiles', 'student_source_set_by')) {
                $table->foreignId('student_source_set_by')
                    ->nullable()
                    ->after('student_source_set_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('user_profiles', 'student_source_meta')) {
                $table->json('student_source_meta')->nullable()->after('student_source_set_by');
            }
        });

        Schema::create('student_source_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('old_student_source_id')->nullable()->constrained('student_sources')->nullOnDelete();
            $table->foreignId('new_student_source_id')->nullable()->constrained('student_sources')->nullOnDelete();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reason')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_source_histories');

        Schema::table('user_profiles', function (Blueprint $table) {
            foreach (['student_source_meta', 'student_source_set_by', 'student_source_set_at', 'student_source_id'] as $column) {
                if (Schema::hasColumn('user_profiles', $column)) {
                    if ($column === 'student_source_id') {
                        $table->dropConstrainedForeignId('student_source_id');
                    } elseif ($column === 'student_source_set_by') {
                        $table->dropConstrainedForeignId('student_source_set_by');
                    } else {
                        $table->dropColumn($column);
                    }
                }
            }
        });

        Schema::dropIfExists('student_sources');
    }
};
