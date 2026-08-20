<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CounsellorFollowup extends Model
{
    protected $fillable = [
        'student_user_id',
        'assigned_to',
        'created_by',
        'student_type',
        'leads',
        'status',
        'name',
        'phone',
        'email',
        'student_source_id',
        'school_name',
        'start_date',
        'weeks',
        'end_date',
        'notes',
        'last_update_at',
        'student_picked_quote',
        'confirmed_price_accommodation',
        'sent_initial_pay_to_team',
        'confirm_initial_pay_to_school',
        'sent_confirmation_visa_to_student',
        'sent_visa_to_school',
        'sent_full_pay_to_team',
        'sent_flight_details_to_school',
        'confirm_full_pay_to_school',
        'sent_final_accommodation_to_student',
        'pickup_followup_2_days_before',
        'student_started',
        'paid_to_student',
        'want_to_extend',
        'linked_booking_type',
        'linked_booking_id',
        // Legacy columns retained in DB but no longer used by the workflow UI.
        'discount_total_amount',
        'pickup_arranged',
        'discount_pay_note',
        'payment_received',
        'emailed_receipt_to_team',
        'paid_to_school',
        'sent_visa_confirmation',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'last_update_at' => 'datetime',
            'weeks' => 'integer',
            'linked_booking_id' => 'integer',
            'discount_total_amount' => 'decimal:2',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_user_id');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function studentSource(): BelongsTo
    {
        return $this->belongsTo(StudentSource::class, 'student_source_id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(CounsellorFollowupEvent::class, 'followup_id');
    }
}
