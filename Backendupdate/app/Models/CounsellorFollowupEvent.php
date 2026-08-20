<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CounsellorFollowupEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'followup_id',
        'actor_user_id',
        'event_type',
        'changes',
        'message',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'changes' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function followup(): BelongsTo
    {
        return $this->belongsTo(CounsellorFollowup::class, 'followup_id');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_user_id');
    }
}
