<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        // 1) Normalize existing phones and clear empties / duplicates.
        $users = DB::table('users')->select('id', 'phone', 'email')->orderBy('id')->get();
        $seenPhones = [];

        foreach ($users as $user) {
            $updates = [];

            $email = is_string($user->email) ? trim($user->email) : '';
            if ($email === '') {
                $updates['email'] = null;
            }

            $rawPhone = is_string($user->phone) ? trim($user->phone) : '';
            if ($rawPhone === '' || str_contains($rawPhone, '@')) {
                $updates['phone'] = null;
            } else {
                $digits = preg_replace('/\D+/', '', $rawPhone) ?? '';
                $normalized = $digits !== '' ? '+'.$digits : null;

                if ($normalized === null) {
                    $updates['phone'] = null;
                } elseif (isset($seenPhones[$normalized])) {
                    // Keep earliest user; clear duplicate phones so unique index can apply.
                    $updates['phone'] = null;
                } else {
                    $seenPhones[$normalized] = (int) $user->id;
                    if ($normalized !== $rawPhone) {
                        $updates['phone'] = $normalized;
                    }
                }
            }

            if ($updates !== []) {
                DB::table('users')->where('id', $user->id)->update($updates);
            }
        }

        // 2) Make email nullable (keep unique).
        if ($driver === 'mysql') {
            DB::statement('ALTER TABLE users MODIFY email VARCHAR(255) NULL');
        } elseif ($driver === 'pgsql') {
            DB::statement('ALTER TABLE users ALTER COLUMN email DROP NOT NULL');
        } else {
            // sqlite / others: recreate uniqueness is enough in practice for tests
            Schema::table('users', function (Blueprint $table) {
                $table->string('email')->nullable()->change();
            });
        }

        // 3) Unique phone (multiple NULLs allowed on MySQL/Postgres).
        if ($driver === 'mysql') {
            $hasPhoneUnique = collect(DB::select("SHOW INDEX FROM users WHERE Column_name = 'phone' AND Non_unique = 0"))
                ->isNotEmpty();
            if (! $hasPhoneUnique) {
                Schema::table('users', function (Blueprint $table) {
                    $table->unique('phone');
                });
            }
        } else {
            try {
                Schema::table('users', function (Blueprint $table) {
                    $table->unique('phone');
                });
            } catch (\Throwable) {
                // already exists
            }
        }
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        Schema::table('users', function (Blueprint $table) {
            try {
                $table->dropUnique(['phone']);
            } catch (\Throwable) {
                //
            }
        });

        $nullEmails = DB::table('users')->whereNull('email')->orderBy('id')->get(['id']);
        foreach ($nullEmails as $user) {
            DB::table('users')->where('id', $user->id)->update([
                'email' => 'user'.$user->id.'@placeholder.local',
            ]);
        }

        if ($driver === 'mysql') {
            DB::statement('ALTER TABLE users MODIFY email VARCHAR(255) NOT NULL');
        } elseif ($driver === 'pgsql') {
            DB::statement('ALTER TABLE users ALTER COLUMN email SET NOT NULL');
        }
    }
};
