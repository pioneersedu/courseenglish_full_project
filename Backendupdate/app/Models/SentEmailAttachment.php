<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class SentEmailAttachment extends Model
{
    protected $fillable = [
        'sent_email_id',
        'original_name',
        'disk',
        'path',
        'mime',
        'size',
        'source',
    ];

    protected function casts(): array
    {
        return [
            'size' => 'integer',
        ];
    }

    public function sentEmail(): BelongsTo
    {
        return $this->belongsTo(SentEmail::class, 'sent_email_id');
    }

    public function absolutePath(): ?string
    {
        if (! $this->path) {
            return null;
        }

        return Storage::disk($this->disk ?: 'local')->path($this->path);
    }
}
