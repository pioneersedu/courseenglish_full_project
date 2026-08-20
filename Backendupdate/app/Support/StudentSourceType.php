<?php

namespace App\Support;

final class StudentSourceType
{
    public const AUTO = 'auto';

    public const MANUAL = 'manual';

    public const ALL = [
        self::AUTO,
        self::MANUAL,
    ];

    /** @return array<string, string> */
    public static function labels(): array
    {
        return [
            self::AUTO => 'Auto',
            self::MANUAL => 'Manual',
        ];
    }

    public static function label(?string $value): string
    {
        if ($value === null || $value === '') {
            return '—';
        }

        return self::labels()[$value] ?? ucfirst($value);
    }

    public static function isValid(?string $value): bool
    {
        return $value !== null && in_array($value, self::ALL, true);
    }
}
