<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentSourceHistory extends Model
{
    protected $fillable = [
        'user_id',
        'old_student_source_id',
        'new_student_source_id',
        'changed_by',
        'reason',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'meta' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function oldSource(): BelongsTo
    {
        return $this->belongsTo(StudentSource::class, 'old_student_source_id');
    }

    public function newSource(): BelongsTo
    {
        return $this->belongsTo(StudentSource::class, 'new_student_source_id');
    }

    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
