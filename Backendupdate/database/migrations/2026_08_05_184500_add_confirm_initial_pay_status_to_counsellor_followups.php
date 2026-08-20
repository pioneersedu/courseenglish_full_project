<?php

use App\Support\CounsellorFollowupEnums;
use App\Support\CounsellorFollowupStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Rows that already sent initial pay but have not confirmed school pay
        // were previously parked on "Ask team for confirmation / visa letter".
        DB::table('counsellor_followups')
            ->where('status', CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA)
            ->where('sent_initial_pay_to_team', CounsellorFollowupEnums::TRI_YES)
            ->where(function ($q) {
                $q->whereNull('confirm_initial_pay_to_school')
                    ->orWhere('confirm_initial_pay_to_school', '');
            })
            ->update(['status' => CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL]);
    }

    public function down(): void
    {
        DB::table('counsellor_followups')
            ->where('status', CounsellorFollowupStatus::CONFIRM_INITIAL_PAY_TO_SCHOOL)
            ->update(['status' => CounsellorFollowupStatus::ASK_TEAM_CONFIRMATION_OR_VISA]);
    }
};
