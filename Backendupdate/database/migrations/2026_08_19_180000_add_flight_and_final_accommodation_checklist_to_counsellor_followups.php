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
            if (! Schema::hasColumn('counsellor_followups', 'sent_flight_details_to_school')) {
                $table->string('sent_flight_details_to_school', 16)->nullable()->after('sent_full_pay_to_team');
            }
            if (! Schema::hasColumn('counsellor_followups', 'sent_final_accommodation_to_student')) {
                $table->string('sent_final_accommodation_to_student', 16)->nullable()->after('confirm_full_pay_to_school');
            }
        });

        // Keep later steps unlocked for rows already past the new cards.
        DB::table('counsellor_followups')
            ->whereIn('confirm_full_pay_to_school', ['yes', 'no_need'])
            ->whereNull('sent_flight_details_to_school')
            ->update(['sent_flight_details_to_school' => 'no_need']);

        DB::table('counsellor_followups')
            ->where(function ($q) {
                $q->where('student_started', 'yes')
                    ->orWhereIn('pickup_followup_2_days_before', ['yes', 'no_need'])
                    ->orWhereIn('status', [
                        'arrange_pickup',
                        'ask_student_started',
                        'pay_to_student',
                        'ask_want_to_extend',
                        'completed',
                    ]);
            })
            ->whereIn('confirm_full_pay_to_school', ['yes', 'no_need'])
            ->whereNull('sent_final_accommodation_to_student')
            ->update(['sent_final_accommodation_to_student' => 'no_need']);
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            if (Schema::hasColumn('counsellor_followups', 'sent_final_accommodation_to_student')) {
                $table->dropColumn('sent_final_accommodation_to_student');
            }
            if (Schema::hasColumn('counsellor_followups', 'sent_flight_details_to_school')) {
                $table->dropColumn('sent_flight_details_to_school');
            }
        });
    }
};
