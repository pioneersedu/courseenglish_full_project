<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('counsellor_followups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_to')->constrained('users')->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('student_type', 32)->default('self_funded');
            $table->string('status', 64)->default('gathering_information');
            $table->string('name');
            $table->string('phone', 50)->nullable();
            $table->string('email')->nullable();
            $table->foreignId('student_source_id')->nullable()->constrained('student_sources')->nullOnDelete();
            $table->string('school_name')->nullable();
            $table->date('start_date')->nullable();
            $table->unsignedSmallInteger('weeks')->nullable();
            $table->date('end_date')->nullable();
            $table->text('notes')->nullable();
            $table->decimal('discount_total_amount', 12, 2)->nullable();
            $table->string('paid_to_student', 16)->nullable();
            $table->string('pickup_arranged', 16)->nullable();
            $table->text('discount_pay_note')->nullable();
            $table->string('payment_received', 32)->nullable();
            $table->string('emailed_receipt_to_team', 16)->nullable();
            $table->string('paid_to_school', 16)->nullable();
            $table->string('sent_visa_confirmation', 16)->nullable();
            $table->timestamps();

            $table->index(['assigned_to', 'status']);
            $table->index('student_user_id');
            $table->index('student_source_id');
            $table->index('updated_at');
            $table->index('start_date');
            $table->index(['name', 'phone', 'email']);
        });

        Schema::create('counsellor_followup_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('followup_id')->constrained('counsellor_followups')->cascadeOnDelete();
            $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('event_type', 64);
            $table->json('changes')->nullable();
            $table->text('message')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['followup_id', 'created_at']);
            $table->index('event_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('counsellor_followup_events');
        Schema::dropIfExists('counsellor_followups');
    }
};
