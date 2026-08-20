<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentSource extends Model
{
    public const CATEGORY_ORGANIC = 'organic';

    public const CATEGORY_PARTNER = 'partner';

    public const CATEGORY_STAFF = 'staff';

    public const CODE_PLATFORM = 'platform';

    public const CODE_ONLINE = 'online';

    public const CODE_PLATFORM_STUDENTS = 'platform_students';

    public const CODE_PLATFORM_AGENTS = 'platform_agents';

    public const CODE_PLATFORM_STUDENTS_AGENTS = 'platform_students_agents';

    public const CODE_MAIN_AGENTS = 'main_agents';

    public const CODE_COUNSELLOR_CREATED = 'counsellor_created';

    protected $fillable = [
        'code',
        'name',
        'name_ar',
        'commission_percent',
        'category',
        'is_active',
        'is_selectable',
        'sort_order',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'commission_percent' => 'decimal:2',
            'is_active' => 'boolean',
            'is_selectable' => 'boolean',
            'meta' => 'array',
        ];
    }

    public function profiles(): HasMany
    {
        return $this->hasMany(UserProfile::class, 'student_source_id');
    }

    public function displayName(?string $locale = null): string
    {
        if ($locale === 'ar' && filled($this->name_ar)) {
            return $this->name_ar;
        }

        return $this->name;
    }

    /** @return list<string> */
    public static function organicCodes(): array
    {
        return [
            self::CODE_PLATFORM,
            self::CODE_ONLINE,
            self::CODE_PLATFORM_STUDENTS,
        ];
    }
}
