<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'student_source_id', 'student_source_set_at', 'student_source_set_by', 'student_source_meta',
        'first_name', 'last_name', 'date_of_birth', 'gender',
        'nationality_country_id', 'current_country_id', 'current_city_id',
        'address_line', 'postal_code', 'secondary_email', 'alt_phone_e164',
        'national_id', 'bank_account_name', 'bank_name', 'bank_account_number',
        'bank_iban', 'bank_swift_code',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'student_source_set_at' => 'datetime',
        'student_source_meta' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function studentSource()
    {
        return $this->belongsTo(StudentSource::class, 'student_source_id');
    }

    public function sourceSetBy()
    {
        return $this->belongsTo(User::class, 'student_source_set_by');
    }

    public function nationalityCountry()
    {
        return $this->belongsTo(Country::class, 'nationality_country_id');
    }

    public function currentCountry()
    {
        return $this->belongsTo(Country::class, 'current_country_id');
    }

    public function currentCity()
    {
        return $this->belongsTo(City::class, 'current_city_id');
    }
}
