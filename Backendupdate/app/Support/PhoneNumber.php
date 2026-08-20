<?php

namespace App\Support;

class PhoneNumber
{
    /**
     * Normalize to E.164-ish (+digits). Empty input returns null.
     */
    public static function normalize(?string $phone): ?string
    {
        if ($phone === null) {
            return null;
        }

        $value = trim($phone);
        if ($value === '') {
            return null;
        }

        // Email masquerading as phone — refuse to normalize.
        if (str_contains($value, '@')) {
            return null;
        }

        $hasPlus = str_starts_with($value, '+');
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if ($digits === '') {
            return null;
        }

        // Drop a leading 0 trunk prefix (e.g. +055… or raw 055…).
        if (str_starts_with($digits, '0') && strlen($digits) > 1) {
            $digits = ltrim($digits, '0');
        }

        // Drop national trunk 0 after a 1–3 digit country code (+9660550… → +966550…).
        if ($hasPlus && preg_match('/^([1-9]\d{0,2})0+(\d{6,})$/', $digits, $m)) {
            $digits = $m[1].$m[2];
        }

        if ($digits === '') {
            return null;
        }

        return '+'.$digits;
    }

    public static function looksLikeEmail(string $value): bool
    {
        return str_contains(trim($value), '@');
    }

    /**
     * Resolve login identifier into ['type' => email|phone, 'value' => string].
     *
     * @return array{type: 'email'|'phone', value: string}|null
     */
    public static function resolveIdentifier(?string $identifier, ?string $legacyEmail = null): ?array
    {
        $raw = trim((string) ($identifier ?: $legacyEmail ?: ''));
        if ($raw === '') {
            return null;
        }

        if (self::looksLikeEmail($raw)) {
            return [
                'type' => 'email',
                'value' => strtolower($raw),
            ];
        }

        $phone = self::normalize($raw);
        if (! $phone) {
            return null;
        }

        return [
            'type' => 'phone',
            'value' => $phone,
        ];
    }
}
