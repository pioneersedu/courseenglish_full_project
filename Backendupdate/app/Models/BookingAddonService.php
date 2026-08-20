<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingAddonService extends Model
{
    protected $fillable = [
        'code',
        'name',
        'ar_name',
        'description',
        'ar_description',
        'price',
        'is_active',
        'show_on_institute_details',
        'sort_order',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'is_active' => 'boolean',
        'show_on_institute_details' => 'boolean',
        'sort_order' => 'integer',
    ];
}
