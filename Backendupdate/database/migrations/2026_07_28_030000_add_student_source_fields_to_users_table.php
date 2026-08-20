<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'student_source_id')) {
                $table->foreignId('student_source_id')
                    ->nullable()
                    ->after('referral_joined_at')
                    ->constrained('student_sources')
                    ->nullOnDelete();
            }
            if (! Schema::hasColumn('users', 'source_type')) {
                $table->string('source_type', 16)->nullable()->after('student_source_id');
            }
        });

        if (! $this->hasIndex('users', 'users_student_source_id_source_type_index')) {
            Schema::table('users', function (Blueprint $table) {
                $table->index(['student_source_id', 'source_type']);
            });
        }

        // Backfill from profile (portable — no MySQL-only UPDATE JOIN)
        $profileSources = DB::table('user_profiles')
            ->whereNotNull('student_source_id')
            ->select(['user_id', 'student_source_id'])
            ->get();

        foreach ($profileSources as $row) {
            DB::table('users')
                ->where('id', $row->user_id)
                ->whereNull('student_source_id')
                ->update(['student_source_id' => $row->student_source_id]);
        }

        // Infer source_type from profile meta channel when possible
        $manualChannels = ['agent_create', 'counsellor_create', 'counsellor_update'];
        $profiles = DB::table('user_profiles')
            ->whereNotNull('student_source_id')
            ->whereNotNull('student_source_meta')
            ->select(['user_id', 'student_source_meta'])
            ->get();

        foreach ($profiles as $row) {
            $meta = is_string($row->student_source_meta)
                ? (json_decode($row->student_source_meta, true) ?: [])
                : ((array) $row->student_source_meta);
            $channel = $meta['channel'] ?? null;
            $type = in_array($channel, $manualChannels, true) ? 'manual' : 'auto';
            DB::table('users')
                ->where('id', $row->user_id)
                ->whereNull('source_type')
                ->update(['source_type' => $type]);
        }

        // Referral students missing source → platform_agents + auto
        $agentSourceId = DB::table('student_sources')->where('code', 'platform_agents')->value('id');
        if ($agentSourceId) {
            DB::table('users')
                ->where('role', 'lg_student')
                ->whereNull('student_source_id')
                ->whereNotNull('referred_by_agent_id')
                ->update([
                    'student_source_id' => $agentSourceId,
                    'source_type' => 'auto',
                ]);

            $userIds = DB::table('users')
                ->where('student_source_id', $agentSourceId)
                ->where('source_type', 'auto')
                ->whereNotNull('referred_by_agent_id')
                ->pluck('id');

            foreach ($userIds as $userId) {
                $exists = DB::table('user_profiles')->where('user_id', $userId)->exists();
                if ($exists) {
                    DB::table('user_profiles')
                        ->where('user_id', $userId)
                        ->whereNull('student_source_id')
                        ->update([
                            'student_source_id' => $agentSourceId,
                            'student_source_set_at' => now(),
                            'student_source_meta' => json_encode([
                                'channel' => 'signup_backfill',
                                'backfilled' => true,
                            ]),
                        ]);
                } else {
                    DB::table('user_profiles')->insert([
                        'user_id' => $userId,
                        'student_source_id' => $agentSourceId,
                        'student_source_set_at' => now(),
                        'student_source_meta' => json_encode([
                            'channel' => 'signup_backfill',
                            'backfilled' => true,
                        ]),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }

        // Remaining lg_students with no source → platform + auto
        $platformSourceId = DB::table('student_sources')->where('code', 'platform')->value('id')
            ?: DB::table('student_sources')->where('code', 'online')->value('id');

        if ($platformSourceId) {
            DB::table('users')
                ->where('role', 'lg_student')
                ->whereNull('student_source_id')
                ->update([
                    'student_source_id' => $platformSourceId,
                    'source_type' => 'auto',
                ]);
        }

        DB::table('users')
            ->whereNotNull('student_source_id')
            ->whereNull('source_type')
            ->update(['source_type' => 'auto']);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'student_source_id')) {
                $table->dropConstrainedForeignId('student_source_id');
            }
            if (Schema::hasColumn('users', 'source_type')) {
                $table->dropColumn('source_type');
            }
        });
    }

    private function hasIndex(string $table, string $indexName): bool
    {
        try {
            $sm = Schema::getConnection()->getSchemaBuilder();
            if (method_exists($sm, 'getIndexes')) {
                foreach ($sm->getIndexes($table) as $index) {
                    if (($index['name'] ?? '') === $indexName) {
                        return true;
                    }
                }
            }
        } catch (\Throwable) {
            // fall through
        }

        return false;
    }
};
