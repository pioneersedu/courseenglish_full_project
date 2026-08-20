<?php

use App\Support\CounsellorFollowupStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            if (! Schema::hasColumn('counsellor_followups', 'sent_initial_pay_to_team')) {
                $table->string('sent_initial_pay_to_team', 16)->nullable()->after('notes');
            }
            if (! Schema::hasColumn('counsellor_followups', 'confirm_initial_pay_to_school')) {
                $table->string('confirm_initial_pay_to_school', 16)->nullable()->after('sent_initial_pay_to_team');
            }
            if (! Schema::hasColumn('counsellor_followups', 'sent_confirmation_visa_to_student')) {
                $table->string('sent_confirmation_visa_to_student', 16)->nullable()->after('confirm_initial_pay_to_school');
            }
            if (! Schema::hasColumn('counsellor_followups', 'sent_visa_to_school')) {
                $table->string('sent_visa_to_school', 16)->nullable()->after('sent_confirmation_visa_to_student');
            }
            if (! Schema::hasColumn('counsellor_followups', 'sent_full_pay_to_team')) {
                $table->string('sent_full_pay_to_team', 16)->nullable()->after('sent_visa_to_school');
            }
            if (! Schema::hasColumn('counsellor_followups', 'confirm_full_pay_to_school')) {
                $table->string('confirm_full_pay_to_school', 16)->nullable()->after('sent_full_pay_to_team');
            }
            if (! Schema::hasColumn('counsellor_followups', 'pickup_followup_2_days_before')) {
                $table->string('pickup_followup_2_days_before', 16)->nullable()->after('confirm_full_pay_to_school');
            }
            if (! Schema::hasColumn('counsellor_followups', 'student_started')) {
                $table->string('student_started', 16)->nullable()->after('pickup_followup_2_days_before');
            }
        });

        // Remap legacy statuses to the new pipeline.
        DB::table('counsellor_followups')
            ->whereIn('status', [
                CounsellorFollowupStatus::LEGACY_GATHERING_INFORMATION,
                CounsellorFollowupStatus::LEGACY_GET_OFFERS,
                CounsellorFollowupStatus::LEGACY_SENT_QUOTES_ASK_CHOOSE,
                CounsellorFollowupStatus::LEGACY_ASK_PAY_OR_INITIAL_FG,
            ])
            ->update(['status' => CounsellorFollowupStatus::SENT_QUOTES_ASK_CHOOSE_PAY_INITIAL_FG]);

        DB::table('counsellor_followups')
            ->where('status', CounsellorFollowupStatus::LEGACY_ASK_GOT_VISA_AND_FINALISE)
            ->update(['status' => CounsellorFollowupStatus::ASK_GOT_VISA]);
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $cols = [
                'sent_initial_pay_to_team',
                'confirm_initial_pay_to_school',
                'sent_confirmation_visa_to_student',
                'sent_visa_to_school',
                'sent_full_pay_to_team',
                'confirm_full_pay_to_school',
                'pickup_followup_2_days_before',
                'student_started',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('counsellor_followups', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
