<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class LanguageSchoolAccommodationPromotion extends Model
{
    use HasFactory;

    protected $fillable = [
        'accommodation_id',
        'name',
        'promo_from',
        'promo_to',
        'discount_type',
        'is_active',
    ];

    protected $casts = [
        'promo_from' => 'date',
        'promo_to' => 'date',
        'is_active' => 'boolean',
    ];

    public function accommodation(): BelongsTo
    {
        return $this->belongsTo(LanguageSchoolAccommodation::class, 'accommodation_id');
    }

    public function tiers(): HasMany
    {
        return $this->hasMany(LanguageSchoolAccommodationPromotionTier::class, 'promotion_id')
            ->orderBy('sort_order')
            ->orderBy('weeks_from');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeCurrentlyValid($query, ?Carbon $on = null)
    {
        $on = ($on ?? now())->toDateString();

        return $query
            ->where(function ($q) use ($on) {
                $q->whereNull('promo_from')->orWhereDate('promo_from', '<=', $on);
            })
            ->where(function ($q) use ($on) {
                $q->whereNull('promo_to')->orWhereDate('promo_to', '>=', $on);
            });
    }

    public function toPricingPayload(): array
    {
        return [
            'id' => $this->id,
            'accommodation_id' => $this->accommodation_id,
            'name' => $this->name,
            'discount_type' => $this->discount_type,
            'promo_from' => optional($this->promo_from)?->format('Y-m-d'),
            'promo_to' => optional($this->promo_to)?->format('Y-m-d'),
            'tiers' => $this->tiers->map(fn (LanguageSchoolAccommodationPromotionTier $tier) => [
                'weeks_from' => (int) $tier->weeks_from,
                'weeks_to' => $tier->weeks_to !== null ? (int) $tier->weeks_to : null,
                'value' => (float) $tier->value,
                'sort_order' => (int) $tier->sort_order,
            ])->values()->all(),
        ];
    }
}
