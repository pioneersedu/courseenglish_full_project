<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SentEmail extends Model
{
    public const STATUS_SENT = 'sent';

    public const STATUS_FAILED = 'failed';

    public const SOURCE_UPLOAD = 'upload';

    public const SOURCE_TEMPLATE = 'template';

    protected $fillable = [
        'email_template_id',
        'template_key',
        'counsellor_followup_id',
        'student_user_id',
        'booking_type',
        'booking_id',
        'sent_by',
        'from_name',
        'from_email',
        'to_emails',
        'cc_emails',
        'bcc_emails',
        'subject',
        'body_html',
        'status',
        'error_message',
        'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'to_emails' => 'array',
            'cc_emails' => 'array',
            'bcc_emails' => 'array',
            'booking_id' => 'integer',
            'sent_at' => 'datetime',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(EmailTemplate::class, 'email_template_id');
    }

    public function followup(): BelongsTo
    {
        return $this->belongsTo(CounsellorFollowup::class, 'counsellor_followup_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_user_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(SentEmailAttachment::class);
    }
}
