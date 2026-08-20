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
            if (! Schema::hasColumn('counsellor_followups', 'student_picked_quote')) {
                $table->string('student_picked_quote', 16)->nullable()->after('discount_pay_note');
            }
            if (! Schema::hasColumn('counsellor_followups', 'confirmed_price_accommodation')) {
                $table->string('confirmed_price_accommodation', 16)->nullable()->after('student_picked_quote');
            }
        });

        // Existing rows already past Ask Initial/Full Pay should keep later steps unlocked.
        $pastStatuses = [
            'confirm_initial_pay_to_school',
            'ask_team_confirmation_or_visa',
            'ask_got_visa',
            'ask_full_pay_or_final_fg',
            'arrange_pickup',
            'ask_student_started',
            'pay_to_student',
            'ask_want_to_extend',
            'completed',
        ];

        DB::table('counsellor_followups')
            ->where(function ($q) use ($pastStatuses) {
                $q->where('sent_initial_pay_to_team', 'yes')
                    ->orWhereIn('status', $pastStatuses);
            })
            ->update([
                'student_picked_quote' => 'yes',
                'confirmed_price_accommodation' => 'yes',
            ]);
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            if (Schema::hasColumn('counsellor_followups', 'confirmed_price_accommodation')) {
                $table->dropColumn('confirmed_price_accommodation');
            }
            if (Schema::hasColumn('counsellor_followups', 'student_picked_quote')) {
                $table->dropColumn('student_picked_quote');
            }
        });
    }
};
