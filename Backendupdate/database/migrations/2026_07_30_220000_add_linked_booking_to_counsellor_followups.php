<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->string('linked_booking_type', 32)->nullable()->after('paid_to_student');
            $table->unsignedBigInteger('linked_booking_id')->nullable()->after('linked_booking_type');
            $table->index(['linked_booking_type', 'linked_booking_id'], 'cf_linked_booking_idx');
        });
    }

    public function down(): void
    {
        Schema::table('counsellor_followups', function (Blueprint $table) {
            $table->dropIndex('cf_linked_booking_idx');
            $table->dropColumn(['linked_booking_type', 'linked_booking_id']);
        });
    }
};
