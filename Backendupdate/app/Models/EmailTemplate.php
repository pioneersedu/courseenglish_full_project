<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EmailTemplate extends Model
{
    public const ROLE_TEAM = 'team';

    public const ROLE_STUDENT = 'student';

    public const ROLE_COUNSELLOR = 'counsellor';

    public const AVAILABLE_ROLES = [
        self::ROLE_TEAM,
        self::ROLE_STUDENT,
        self::ROLE_COUNSELLOR,
    ];

    protected $fillable = [
        'key',
        'name',
        'description',
        'subject',
        'body_html',
        'from_name',
        'from_email',
        'to_roles',
        'to_emails',
        'cc_emails',
        'bcc_emails',
        'is_active',
        'sort_order',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'to_roles' => 'array',
            'to_emails' => 'array',
            'cc_emails' => 'array',
            'bcc_emails' => 'array',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(EmailTemplateAttachment::class)->orderBy('sort_order')->orderBy('id');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public static function roleLabels(): array
    {
        return [
            self::ROLE_TEAM => 'Team',
            self::ROLE_STUDENT => 'Student',
            self::ROLE_COUNSELLOR => 'Counsellor',
        ];
    }
}
