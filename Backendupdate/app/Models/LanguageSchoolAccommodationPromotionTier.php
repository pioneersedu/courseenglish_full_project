<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LanguageSchoolAccommodationPromotionTier extends Model
{
    use HasFactory;

    protected $fillable = [
        'promotion_id',
        'weeks_from',
        'weeks_to',
        'value',
        'sort_order',
    ];

    protected $casts = [
        'weeks_from' => 'integer',
        'weeks_to' => 'integer',
        'value' => 'decimal:2',
        'sort_order' => 'integer',
    ];

    public function promotion(): BelongsTo
    {
        return $this->belongsTo(LanguageSchoolAccommodationPromotion::class, 'promotion_id');
    }
}
