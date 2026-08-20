<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LanguageSchoolPioneersDiscount extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'ar_name',
        'weeks',
        'discount_amount',
        'discount_full_for',
        'benefit_type',
        'is_repeatable',
        'linked_addon_code',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'weeks' => 'integer',
        'discount_amount' => 'decimal:2',
        'is_repeatable' => 'boolean',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];
}
