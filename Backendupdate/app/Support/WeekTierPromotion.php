<?php

namespace App\Support;

class WeekTierPromotion
{
    /**
     * Build normalized tiers from sheet-style cat/value pairs.
     * Example: cats=[1,11], values=[10,20] →
     *   [{weeks_from:1, weeks_to:10, value:10}, {weeks_from:11, weeks_to:null, value:20}]
     *
     * @param  list<int|float|string|null>  $cats
     * @param  list<int|float|string|null>  $values
     * @return list<array{weeks_from:int, weeks_to:int|null, value:float, sort_order:int}>
     */
    public static function tiersFromCatsAndValues(array $cats, array $values): array
    {
        $raw = [];
        $count = max(count($cats), count($values));

        for ($i = 0; $i < $count; $i++) {
            $cat = $cats[$i] ?? null;
            $value = $values[$i] ?? null;
            if ($cat === null || $cat === '' || $value === null || $value === '') {
                continue;
            }
            $raw[] = [
                'weeks_from' => (int) $cat,
                'value' => (float) $value,
            ];
        }

        usort($raw, fn (array $a, array $b) => $a['weeks_from'] <=> $b['weeks_from']);

        $tiers = [];
        foreach ($raw as $index => $row) {
            $nextFrom = $raw[$index + 1]['weeks_from'] ?? null;
            $tiers[] = [
                'weeks_from' => $row['weeks_from'],
                'weeks_to' => $nextFrom !== null ? max($row['weeks_from'], $nextFrom - 1) : null,
                'value' => $row['value'],
                'sort_order' => $index + 1,
            ];
        }

        return $tiers;
    }

    /**
     * @param  list<array{weeks_from?:int, weeks_to?:int|null, value?:float|int|string}>  $tiers
     * @return array{weeks_from:int, weeks_to:int|null, value:float}|null
     */
    public static function pickTier(array $tiers, int $weeks): ?array
    {
        $weeks = max(1, $weeks);
        $match = null;

        foreach ($tiers as $tier) {
            $from = (int) ($tier['weeks_from'] ?? 0);
            $to = array_key_exists('weeks_to', $tier) && $tier['weeks_to'] !== null
                ? (int) $tier['weeks_to']
                : null;

            if ($weeks < $from) {
                continue;
            }
            if ($to !== null && $weeks > $to) {
                continue;
            }

            if ($match === null || $from >= (int) $match['weeks_from']) {
                $match = [
                    'weeks_from' => $from,
                    'weeks_to' => $to,
                    'value' => (float) ($tier['value'] ?? 0),
                ];
            }
        }

        return $match;
    }

    public static function computeAmount(float $base, string $discountType, float $value): float
    {
        if ($base <= 0 || $value <= 0) {
            return 0.0;
        }

        if ($discountType === 'flat') {
            return round(min($value, $base), 2);
        }

        return round($base * ($value / 100), 2);
    }

    /**
     * Resolve discount for a promo payload + weeks.
     *
     * @param  array{name?:string, discount_type?:string, tiers?:list<array<string,mixed>}|null}|null  $promo
     * @return array{amount:float, percent:float, type:string|null, value:float, tier:array|null, name:string|null}
     */
    public static function resolve(?array $promo, float $base, int $weeks): array
    {
        $name = filled($promo['name'] ?? null) ? trim((string) $promo['name']) : null;

        if (! $promo || empty($promo['tiers'])) {
            return [
                'amount' => 0.0,
                'percent' => 0.0,
                'type' => null,
                'value' => 0.0,
                'tier' => null,
                'name' => $name,
            ];
        }

        $type = ($promo['discount_type'] ?? 'percentage') === 'flat' ? 'flat' : 'percentage';
        $tier = self::pickTier($promo['tiers'], $weeks);
        if (! $tier) {
            return [
                'amount' => 0.0,
                'percent' => 0.0,
                'type' => $type,
                'value' => 0.0,
                'tier' => null,
                'name' => $name,
            ];
        }

        $value = (float) $tier['value'];
        $amount = self::computeAmount($base, $type, $value);

        return [
            'amount' => $amount,
            'percent' => $type === 'percentage' ? $value : 0.0,
            'type' => $type,
            'value' => $value,
            'tier' => $tier,
            'name' => $name,
        ];
    }

    public static function normalizeDiscountType(?string $raw): string
    {
        $value = strtolower(trim((string) $raw));

        if (in_array($value, ['flat', 'fixed', 'fix', 'amount', 'cash'], true)) {
            return 'flat';
        }

        return 'percentage';
    }
}
