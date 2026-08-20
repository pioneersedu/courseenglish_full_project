<?php

namespace App\Services\LanguageCourse;

use App\Support\WeekTierPromotion;

class LanguageCoursePricingService
{
    private const FREE_FOR_ALIASES = [
        'pickup' => 'pickup',
        'airport_pickup' => 'pickup',
        'airport pickup' => 'pickup',
        'insurance' => 'insurance',
        'registration' => 'registration',
        'registration_fee' => 'registration',
        'material_books' => 'material_books',
        'material' => 'material_books',
        'books' => 'material_books',
        'accommodation' => 'accommodation',
        'acc' => 'accommodation',
    ];

    /**
     * @param  array<string, mixed>|null  $selectedCourse
     * @param  array<string, mixed>|null  $selectedAccommodation
     * @param  array<string, mixed>|null  $selectedPickup
     * @param  list<array<string, mixed>>  $selectedInsurances
     * @param  list<array<string, mixed>>  $selectedSupplements
     * @param  array<string, mixed>|null  $registrationFeeObj
     * @param  list<array<string, mixed>>  $pioneersDiscounts
     * @param  list<array<string, mixed>>  $discounts
     * @param  array<string, string>  $supplementLabels
     * @return array<string, mixed>
     */
    public function compute(array $params): array
    {
        $selectedCourse = $params['selectedCourse'] ?? null;
        $selectedCourseId = $params['selectedCourseId'] ?? null;
        $selectedAccommodation = $params['selectedAccommodation'] ?? null;
        $selectedPickup = $params['selectedPickup'] ?? null;
        $selectedInsurances = $params['selectedInsurances'] ?? [];
        $selectedSupplements = $params['selectedSupplements'] ?? [];
        $weeks = max(1, (int) ($params['weeks'] ?? 1));
        $startDate = $params['startDate'] ?? null;
        $accAge = $params['accAge'] ?? null;
        $currency = strtoupper((string) ($params['currency'] ?? 'GBP'));
        $registrationFeeObj = $params['registrationFeeObj'] ?? null;
        $pioneersDiscounts = $params['pioneersDiscounts'] ?? [];
        $discounts = $params['discounts'] ?? [];
        $branchCoursePromotion = $params['branchCoursePromotion'] ?? null;
        $accommodationPromotion = $params['accommodationPromotion'] ?? null;
        $supplementLabels = $params['supplementLabels'] ?? [];
        $optionalAddonServices = $params['optionalAddonServices'] ?? [];
        $selectedAddonCodes = $params['selectedAddonCodes'] ?? [];

        $weeklyCourseFee = $selectedCourse
            ? $this->resolveWeeklyCourseFee($selectedCourse, $weeks, $currency)
            : 0.0;
        $courseTotal = $weeklyCourseFee * $weeks;

        $weeklyAccFee = $selectedAccommodation
            ? $this->getItemPrice($selectedAccommodation, $currency, 'fee_per_week', 'fee_per_week_prices')
            : 0.0;
        $accTotalGross = $selectedAccommodation ? $weeklyAccFee * $weeks : 0.0;

        $coursePromo = $this->resolveCoursePromotion(
            $selectedCourseId,
            $discounts,
            $selectedCourse,
            $branchCoursePromotion,
            $courseTotal,
            $weeks,
        );

        $accPromo = WeekTierPromotion::resolve(
            is_array($accommodationPromotion) ? $accommodationPromotion : null,
            $accTotalGross,
            $weeks,
        );
        $accTotal = max(0.0, $accTotalGross - $accPromo['amount']);

        $courseDiscountPercent = $coursePromo['percent'];
        $courseDiscountAmount = $coursePromo['amount'];
        $courseDiscountType = $coursePromo['type'];
        $courseDiscountName = $coursePromo['name'] ?? (is_array($branchCoursePromotion) ? ($branchCoursePromotion['name'] ?? null) : null);
        $accommodationDiscountPercent = $accPromo['percent'];
        $accommodationDiscountAmount = $accPromo['amount'];
        $accommodationDiscountType = $accPromo['type'];
        $accommodationDiscountName = $accPromo['name']
            ?? (is_array($accommodationPromotion) ? ($accommodationPromotion['name'] ?? null) : null);

        $oneTimeFees = [];

        if ($selectedCourse) {
            $materialFee = $this->getItemPrice($selectedCourse, $currency, 'material_books_fee', 'material_books_prices');
            if ($materialFee > 0) {
                $oneTimeFees[] = [
                    'key' => 'material_books',
                    'label' => $supplementLabels['material_books'] ?? 'Material / Books Fee',
                    'ar_label' => 'رسوم المواد والكتب',
                    'total' => $materialFee,
                ];
            }

            $regFee = $this->getItemPrice($selectedCourse, $currency, 'registration_admin_fee', 'registration_admin_prices');
            if ($regFee > 0) {
                $oneTimeFees[] = [
                    'key' => 'registration',
                    'label' => $supplementLabels['registration'] ?? 'Registration Fee',
                    'ar_label' => 'رسوم التسجيل',
                    'total' => $regFee,
                ];
            }

            $mandatoryFee = $this->getItemPrice($selectedCourse, $currency, 'mandatory_additional_fee', 'mandatory_additional_prices');
            if ($mandatoryFee > 0) {
                $oneTimeFees[] = [
                    'key' => 'mandatory',
                    'label' => $selectedCourse['mandatory_additional_fee_name']
                        ?? ($supplementLabels['mandatory'] ?? 'Mandatory Fee'),
                    'ar_label' => $selectedCourse['mandatory_additional_fee_name_ar'] ?? 'رسوم إضافية إلزامية',
                    'total' => $mandatoryFee,
                ];
            }

            $mandatoryWeekly = $this->resolveMandatoryWeeklyFee(
                $selectedCourse,
                $weeks,
                $startDate,
                $currency,
                $supplementLabels,
            );
            if ($mandatoryWeekly !== null) {
                $oneTimeFees[] = $mandatoryWeekly;
            }
        } elseif ($registrationFeeObj) {
            $regFee = $this->getItemPrice($registrationFeeObj, $currency, 'amount', 'prices');
            if ($regFee > 0) {
                $oneTimeFees[] = [
                    'key' => 'registration',
                    'label' => $supplementLabels['registration'] ?? 'Registration Fee',
                    'ar_label' => 'رسوم التسجيل',
                    'total' => $regFee,
                ];
            }
        }

        $accSupplements = $selectedAccommodation
            ? $this->getAccommodationSupplements($selectedAccommodation, $weeks, $startDate, $accAge, $currency, $supplementLabels)
            : [];

        $pickupTotal = $selectedPickup
            ? $this->getItemPrice($selectedPickup, $currency, 'price', 'prices')
            : 0.0;

        $insuranceLines = [];
        foreach ($selectedInsurances as $insurance) {
            $insuranceLines = array_merge(
                $insuranceLines,
                $this->getInsurancePricing($insurance, $weeks, $currency, $supplementLabels)['lines'],
            );
        }
        $insuranceTotal = array_sum(array_column($insuranceLines, 'total'));

        $supplementLines = [];
        foreach ($selectedSupplements as $supplement) {
            $total = $this->getItemPrice($supplement, $currency, 'price', 'prices')
                ?: $this->getItemPrice($supplement, $currency, 'amount', 'prices');
            if ($total > 0) {
                $supplementLines[] = [
                    'key' => 'supplement_' . ($supplement['id'] ?? ''),
                    'id' => $supplement['id'] ?? null,
                    'label' => $supplement['name'] ?? '',
                    'ar_label' => $supplement['ar_name'] ?? null,
                    'total' => $total,
                    'perWeek' => false,
                ];
            }
        }
        $supplementsExtraTotal = array_sum(array_column($supplementLines, 'total'));

        $pioneers = $this->applyPioneersBenefits([
            'selectedWeeks' => $weeks,
            'pioneersDiscounts' => $pioneersDiscounts,
            'currency' => $currency,
            'pickupTotal' => $pickupTotal,
            'insuranceTotal' => $insuranceTotal,
            'insuranceLines' => $insuranceLines,
            'accTotal' => $accTotal,
            'oneTimeFees' => $oneTimeFees,
        ]);

        $addons = $this->applyOptionalAddons([
            'selectedWeeks' => $weeks,
            'currency' => $currency,
            'optionalAddonServices' => $optionalAddonServices,
            'selectedAddonCodes' => $selectedAddonCodes,
            'qualifyingTiers' => $pioneers['qualifying'],
        ]);

        $adjustedOneTimeTotal = array_sum(array_column($pioneers['adjustedOneTimeFees'], 'total'));
        $accSupplementsTotal = array_sum(array_column($accSupplements, 'total'));

        $subtotal = $courseTotal
            + $pioneers['adjustedAccTotal']
            + $adjustedOneTimeTotal
            + $accSupplementsTotal
            + $pioneers['adjustedPickupTotal']
            + $pioneers['adjustedInsuranceTotal']
            + $supplementsExtraTotal
            + $addons['addonsSubtotal'];

        $total = $subtotal - $courseDiscountAmount - $pioneers['cashTotal'];

        $pioneersWaiverLines = $this->buildPioneersWaiverLines(
            $pioneers['freeLines'],
            $pioneers,
            $pickupTotal,
            $accTotal,
        );
        $pioneersWaiverTotal = round(array_sum(array_column($pioneersWaiverLines, 'total')), 2);
        $compareSubtotal = round($subtotal + $pioneersWaiverTotal + $accommodationDiscountAmount, 2);

        return [
            'weeklyCourseFee' => $weeklyCourseFee,
            'courseTotal' => round($courseTotal, 2),
            'weeklyAccFee' => $weeklyAccFee,
            'accTotal' => round($accTotalGross, 2),
            'accPrice' => round($pioneers['adjustedAccTotal'], 2),
            'accOriginalTotal' => $pioneers['accWaived'] ? round($pioneers['accOriginalTotal'], 2) : round($accTotalGross, 2),
            'accWaived' => $pioneers['accWaived'],
            'oneTimeFees' => $pioneers['adjustedOneTimeFees'],
            'accSupplements' => $accSupplements,
            'insuranceLines' => $pioneers['adjustedInsuranceLines'],
            'insuranceTotal' => round($pioneers['adjustedInsuranceTotal'], 2),
            'supplementLines' => $supplementLines,
            'pickupTotal' => round($pioneers['adjustedPickupTotal'], 2),
            'pickupOriginalTotal' => round($pioneers['pickupOriginalTotal'], 2),
            'pickupWaived' => $pioneers['pickupWaived'],
            'pioneersCashLines' => $pioneers['cashLines'],
            'pioneersFreeLines' => $pioneers['freeLines'],
            'pioneersWaiverLines' => $pioneersWaiverLines,
            'pioneersWaiverTotal' => $pioneersWaiverTotal,
            'pioneersCashTotal' => round($pioneers['cashTotal'], 2),
            'addonLines' => $addons['lines'],
            'addonsSubtotal' => round($addons['addonsSubtotal'], 2),
            'nextPioneersTier' => $this->resolveNextPioneersTier($weeks, $pioneersDiscounts),
            'courseDiscountPercent' => $courseDiscountPercent,
            'courseDiscountType' => $courseDiscountType,
            'courseDiscountAmount' => round($courseDiscountAmount, 2),
            'courseDiscountName' => filled($courseDiscountName) ? trim((string) $courseDiscountName) : null,
            'accommodationDiscountPercent' => $accommodationDiscountPercent,
            'accommodationDiscountType' => $accommodationDiscountType,
            'accommodationDiscountAmount' => round($accommodationDiscountAmount, 2),
            'accommodationDiscountName' => filled($accommodationDiscountName) ? trim((string) $accommodationDiscountName) : null,
            'subtotal' => round($subtotal, 2),
            'compareSubtotal' => $compareSubtotal,
            'total' => round(max(0, $total), 2),
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $freeLines
     * @param  array<string, mixed>  $pioneers
     * @return list<array<string, mixed>>
     */
    private function buildPioneersWaiverLines(array $freeLines, array $pioneers, float $pickupTotal, float $accTotal): array
    {
        $lines = [];

        foreach ($freeLines as $line) {
            $waiverTotal = 0.0;
            $freeFor = $line['freeFor'] ?? null;

            if ($freeFor === 'pickup' && ($pioneers['pickupWaived'] ?? false)) {
                $waiverTotal = $pickupTotal;
            } elseif ($freeFor === 'material_books') {
                foreach ($pioneers['adjustedOneTimeFees'] ?? [] as $fee) {
                    if (($fee['waived'] ?? false) && $this->isMaterialBooksFee($fee)) {
                        $waiverTotal += (float) ($fee['originalTotal'] ?? $fee['total'] ?? 0);
                    }
                }
            } elseif ($freeFor === 'accommodation' && ($pioneers['accWaived'] ?? false)) {
                $waiverTotal = $accTotal;
            }

            if ($waiverTotal <= 0) {
                continue;
            }

            $lines[] = [
                'key' => $line['key'] ?? ('pioneers_waiver_' . ($line['id'] ?? '')),
                'id' => $line['id'] ?? null,
                'label' => $line['label'] ?? 'Discount',
                'ar_label' => $line['ar_label'] ?? 'خصم',
                'freeFor' => $freeFor,
                'total' => round($waiverTotal, 2),
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, float|int|string|null>  $prices
     */
    public function getPriceFromMap(?array $prices, string $currency): ?float
    {
        if (!$prices || !$currency) {
            return null;
        }

        $code = strtoupper($currency);
        if (array_key_exists($code, $prices) && $prices[$code] !== null) {
            return (float) $prices[$code];
        }

        $lower = strtolower($code);
        if (array_key_exists($lower, $prices) && $prices[$lower] !== null) {
            return (float) $prices[$lower];
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $item
     */
    public function getItemPrice(array $item, string $currency, ?string $field = null, ?string $pricesKey = null): float
    {
        $code = strtoupper($currency);

        if ($pricesKey && ! empty($item[$pricesKey]) && is_array($item[$pricesKey])) {
            $mapped = $this->getPriceFromMap($item[$pricesKey], $code);
            if ($mapped !== null) {
                return $mapped;
            }
        }

        if (! empty($item['prices']) && is_array($item['prices']) && ! isset($item['prices']['new'])) {
            $mapped = $this->getPriceFromMap($item['prices'], $code);
            if ($mapped !== null) {
                return $mapped;
            }
        }

        if ($field) {
            $fieldPricesKey = $field . '_prices';
            if (! empty($item[$fieldPricesKey]) && is_array($item[$fieldPricesKey])) {
                $mapped = $this->getPriceFromMap($item[$fieldPricesKey], $code);
                if ($mapped !== null) {
                    return $mapped;
                }
            }

            if ($code === 'SAR' && isset($item[$field . '_sar'])) {
                return (float) $item[$field . '_sar'];
            }
            if ($code === 'GBP' && isset($item[$field . '_gbp'])) {
                return (float) $item[$field . '_gbp'];
            }
        }

        if (! empty($item['prices']['new']) && is_array($item['prices']['new'])) {
            $mapped = $this->getPriceFromMap($item['prices']['new'], $code);
            if ($mapped !== null) {
                return $mapped;
            }
        }

        if ($code === 'SAR' && isset($item['price_sar'])) {
            return (float) $item['price_sar'];
        }
        if ($code === 'GBP' && isset($item['price_gbp'])) {
            return (float) $item['price_gbp'];
        }

        $baseCurrency = strtoupper((string) ($item['base_currency'] ?? 'GBP'));
        if ($code === $baseCurrency) {
            if ($field && isset($item[$field])) {
                return (float) $item[$field];
            }
            foreach (['price', 'amount', 'fee_per_week'] as $fallback) {
                if (isset($item[$fallback])) {
                    return (float) $item[$fallback];
                }
            }
        }

        return 0.0;
    }

    /**
     * @param  array<string, mixed>  $course
     */
    public function resolveWeeklyCourseFee(array $course, int $weeks, string $currency): float
    {
        $selectedWeeks = max(1, $weeks);
        $tiers = is_array($course['week_tiers'] ?? null) ? $course['week_tiers'] : [];

        if ($tiers === []) {
            return $this->getItemPrice($course, $currency, 'price_per_week', 'price_per_week_prices')
                ?: $this->getItemPrice($course, $currency, 'price', 'price_per_week_prices');
        }

        $matched = $tiers[0];
        foreach ($tiers as $tier) {
            if ((int) ($tier['from_weeks'] ?? 0) <= $selectedWeeks) {
                $matched = $tier;
            } else {
                break;
            }
        }

        return $this->getPriceFromMap($matched['prices'] ?? null, $currency)
            ?? (float) ($matched['weekly_fee'] ?? 0);
    }

    /**
     * @param  array<string, mixed>  $accommodation
     * @param  array<string, string>  $labels
     * @return list<array<string, mixed>>
     */
    public function getAccommodationSupplements(
        array $accommodation,
        int $weeks,
        mixed $startDate,
        mixed $accAge,
        string $currency,
        array $labels = [],
    ): array {
        $supplements = $accommodation['supplements'] ?? null;
        if (! is_array($supplements)) {
            return [];
        }

        $selectedWeeks = max(1, $weeks);
        $items = [];

        foreach (['summer' => 'Summer Supplement', 'winter' => 'Winter Supplement', 'other' => 'Additional Supplement'] as $key => $fallback) {
            $entry = $supplements[$key] ?? null;
            if (! is_array($entry) || (float) ($entry['fee'] ?? 0) <= 0 || empty($entry['start_date']) || empty($entry['end_date']) || ! $startDate) {
                continue;
            }

            $overlappingWeeks = $this->countOverlappingWeeks($startDate, $selectedWeeks, $entry['start_date'], $entry['end_date']);
            if ($overlappingWeeks <= 0) {
                continue;
            }

            $unit = $this->getPriceFromMap($entry['prices'] ?? null, $currency) ?? (float) ($entry['fee'] ?? 0);
            $perWeek = (bool) ($entry['per_week'] ?? false);
            $items[] = [
                'key' => $key,
                'label' => $key === 'other' && ! empty($entry['name']) ? $entry['name'] : ($labels[$key] ?? $fallback),
                'unit' => $unit,
                'total' => $perWeek ? $unit * $overlappingWeeks : $unit,
                'perWeek' => $perWeek,
                'weeks' => $overlappingWeeks,
                'start_date' => $entry['start_date'] ?? null,
                'end_date' => $entry['end_date'] ?? null,
            ];
        }

        $under18 = $supplements['under_18'] ?? null;
        $minAge = (int) ($accommodation['min_age'] ?? 0);
        $studentAge = $accAge !== null ? (int) $accAge : null;

        if (
            is_array($under18)
            && (float) ($under18['fee'] ?? 0) > 0
            && $minAge > 0
            && $studentAge !== null
            && $studentAge < $minAge
        ) {
            $unit = $this->getPriceFromMap($under18['prices'] ?? null, $currency) ?? (float) ($under18['fee'] ?? 0);
            $perWeek = (bool) ($under18['per_week'] ?? false);
            $items[] = [
                'key' => 'under_18',
                'label' => $labels['under_18'] ?? 'Under 18 Supplement',
                'unit' => $unit,
                'total' => $perWeek ? $unit * $selectedWeeks : $unit,
                'perWeek' => $perWeek,
                'weeks' => $selectedWeeks,
            ];
        }

        return $items;
    }

    /**
     * @param  array<string, mixed>  $insurance
     * @param  array<string, string>  $labels
     * @return array{lines: list<array<string, mixed>>, total: float, weeklyUnit: float, adminFee: float}
     */
    public function getInsurancePricing(array $insurance, int $weeks, string $currency, array $labels = []): array
    {
        $selectedWeeks = max(1, $weeks);
        $weeklyUnit = $this->getItemPrice($insurance, $currency, 'price', 'prices')
            ?: $this->getItemPrice($insurance, $currency, 'amount', 'prices');
        $adminFee = $this->getItemPrice($insurance, $currency, 'admin_fee', 'admin_fee_prices');

        $lines = [];

        if ($weeklyUnit > 0) {
            $lines[] = [
                'key' => 'insurance_weekly',
                'label' => $labels['insurance'] ?? ($insurance['name'] ?? 'Insurance'),
                'unit' => $weeklyUnit,
                'weeks' => $selectedWeeks,
                'perWeek' => true,
                'total' => $weeklyUnit * $selectedWeeks,
            ];
        }

        if ($adminFee > 0) {
            $lines[] = [
                'key' => 'insurance_admin',
                'label' => $labels['insurance_admin'] ?? 'Insurance Admin Fee',
                'total' => $adminFee,
                'perWeek' => false,
            ];
        }

        return [
            'lines' => $lines,
            'total' => array_sum(array_column($lines, 'total')),
            'weeklyUnit' => $weeklyUnit,
            'adminFee' => $adminFee,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $discounts
     * @param  array<string, mixed>|null  $selectedCourse
     * @param  array<string, mixed>|null  $branchCoursePromotion
     * @return array{amount:float, percent:float, type:string|null, value:float, tier:array|null}
     */
    public function resolveCoursePromotion(
        mixed $selectedCourseId,
        array $discounts,
        ?array $selectedCourse,
        ?array $branchCoursePromotion,
        float $courseTotal,
        int $weeks,
    ): array {
        if (is_array($branchCoursePromotion) && ! empty($branchCoursePromotion['tiers'])) {
            return WeekTierPromotion::resolve($branchCoursePromotion, $courseTotal, $weeks);
        }

        // Legacy catalog shape: [{course_id, discount_percentage, tiers?, discount_type?}]
        $coursePromos = array_values(array_filter(
            $discounts,
            function (array $entry) use ($selectedCourseId) {
                if (! empty($entry['tiers'])) {
                    return empty($entry['course_id'])
                        || (int) ($entry['course_id'] ?? 0) === (int) $selectedCourseId
                        || empty($entry['branch_id']);
                }

                return empty($entry['course_id'])
                    || (int) ($entry['course_id'] ?? 0) === (int) $selectedCourseId;
            },
        ));

        foreach ($coursePromos as $entry) {
            if (! empty($entry['tiers'])) {
                return WeekTierPromotion::resolve($entry, $courseTotal, $weeks);
            }
        }

        $percent = 0.0;
        if ($coursePromos !== []) {
            $percent = (float) max(array_map(
                fn (array $entry) => (float) ($entry['discount_percentage'] ?? $entry['value'] ?? 0),
                $coursePromos,
            ));
        } else {
            $percent = (float) ($selectedCourse['discount_percent']
                ?? $selectedCourse['promotion_percentage']
                ?? 0);
        }

        if ($percent <= 0) {
            return [
                'amount' => 0.0,
                'percent' => 0.0,
                'type' => null,
                'value' => 0.0,
                'tier' => null,
                'name' => null,
            ];
        }

        return [
            'amount' => WeekTierPromotion::computeAmount($courseTotal, 'percentage', $percent),
            'percent' => $percent,
            'type' => 'percentage',
            'value' => $percent,
            'tier' => null,
            'name' => filled($coursePromos[0]['name'] ?? null)
                ? trim((string) $coursePromos[0]['name'])
                : null,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $discounts
     * @param  array<string, mixed>|null  $selectedCourse
     * @deprecated Use resolveCoursePromotion()
     */
    public function resolveCoursePromotionPercent(mixed $selectedCourseId, array $discounts, ?array $selectedCourse): float
    {
        return $this->resolveCoursePromotion(
            $selectedCourseId,
            $discounts,
            $selectedCourse,
            null,
            100.0,
            max(1, (int) ($selectedCourse['weeks'] ?? 12)),
        )['percent'];
    }

    /**
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    private function applyPioneersBenefits(array $params): array
    {
        $qualifying = $this->resolveQualifyingPioneersDiscounts(
            (int) $params['selectedWeeks'],
            $params['pioneersDiscounts'] ?? [],
            (string) $params['currency'],
        );

        $waivedKeys = [];
        $cashLines = [];
        $freeLines = [];
        $cashTotal = 0.0;

        foreach ($qualifying as $tier) {
            if (($tier['type'] ?? '') === 'free_item') {
                $waivedKeys[] = $tier['freeFor'];
                $freeLines[] = [
                    'key' => 'pioneers_free_' . ($tier['id'] ?? ''),
                    'id' => $tier['id'] ?? null,
                    'label' => $tier['name'] ?? '',
                    'ar_label' => $tier['ar_name'] ?? null,
                    'freeFor' => $tier['freeFor'],
                    'tierWeeks' => $tier['tierWeeks'],
                    'type' => 'free_item',
                ];
                continue;
            }

            if (($tier['total'] ?? 0) > 0) {
                $cashLines[] = [
                    'key' => 'pioneers_cash_' . ($tier['id'] ?? ''),
                    'id' => $tier['id'] ?? null,
                    'code' => $tier['code'] ?? null,
                    'label' => $tier['name'] ?? '',
                    'ar_label' => $tier['ar_name'] ?? null,
                    'type' => 'cash',
                    'tierWeeks' => $tier['tierWeeks'],
                    'multiplier' => $tier['multiplier'],
                    'unitAmount' => $tier['unitAmount'],
                    'total' => $tier['total'],
                ];
                $cashTotal += (float) $tier['total'];
            }
        }

        $waivedSet = array_flip($waivedKeys);

        // Transportation / bus_transfer is a flat cash benefit (like SIM), unrelated to airport pickup.
        // Keep it even when free airport pickup applies.
        $oneTimeFees = $params['oneTimeFees'] ?? [];
        $insuranceLines = $params['insuranceLines'] ?? [];

        $adjustedOneTimeFees = array_map(function (array $fee) use ($waivedSet) {
            if (($fee['key'] ?? '') === 'registration' && isset($waivedSet['registration'])) {
                return array_merge($fee, ['originalTotal' => $fee['total'], 'total' => 0, 'waived' => true]);
            }
            if (isset($waivedSet['material_books']) && $this->isMaterialBooksFee($fee)) {
                return array_merge($fee, [
                    'originalTotal' => $fee['total'],
                    'total' => 0,
                    'waived' => true,
                    'key' => ($fee['key'] ?? '') === 'material_books' ? 'material_books' : ($fee['key'] ?? 'material_books'),
                    'materialWaiver' => true,
                ]);
            }

            return $fee;
        }, $oneTimeFees);

        $adjustedInsuranceLines = array_map(function (array $line) use ($waivedSet) {
            if (isset($waivedSet['insurance'])) {
                return array_merge($line, ['originalTotal' => $line['total'], 'total' => 0, 'waived' => true]);
            }

            return $line;
        }, $insuranceLines);

        $pickupTotal = (float) ($params['pickupTotal'] ?? 0);
        $insuranceTotal = (float) ($params['insuranceTotal'] ?? 0);
        $accTotal = (float) ($params['accTotal'] ?? 0);

        return [
            'qualifying' => $qualifying,
            'cashLines' => $cashLines,
            'freeLines' => $freeLines,
            'cashTotal' => $cashTotal,
            'adjustedPickupTotal' => isset($waivedSet['pickup']) ? 0.0 : $pickupTotal,
            'pickupWaived' => isset($waivedSet['pickup']),
            'pickupOriginalTotal' => $pickupTotal,
            'adjustedInsuranceTotal' => isset($waivedSet['insurance']) ? 0.0 : $insuranceTotal,
            'adjustedInsuranceLines' => $adjustedInsuranceLines,
            'adjustedAccTotal' => isset($waivedSet['accommodation']) ? 0.0 : $accTotal,
            'accWaived' => isset($waivedSet['accommodation']),
            'accOriginalTotal' => $accTotal,
            'adjustedOneTimeFees' => $adjustedOneTimeFees,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $tiers
     * @return list<array<string, mixed>>
     */
    private function resolveQualifyingPioneersDiscounts(int $weeks, array $tiers, string $currency): array
    {
        $selectedWeeks = max(1, $weeks);
        $qualifying = [];

        foreach ($tiers as $tier) {
            if ($selectedWeeks < (int) ($tier['weeks'] ?? 0)) {
                continue;
            }

            $tierWeeks = max(1, (int) ($tier['weeks'] ?? 1));
            $isRepeatable = (bool) ($tier['is_repeatable'] ?? false);
            $multiplier = $isRepeatable
                ? intdiv($selectedWeeks, $tierWeeks)
                : 1;
            $freeFor = $this->normalizePioneersFreeFor($tier['discount_full_for'] ?? null);

            if ($freeFor) {
                $qualifying[] = [
                    'id' => $tier['id'] ?? null,
                    'code' => $tier['code'] ?? null,
                    'name' => $tier['name'] ?? '',
                    'ar_name' => $tier['ar_name'] ?? null,
                    'type' => 'free_item',
                    'freeFor' => $freeFor,
                    'tierWeeks' => $tierWeeks,
                    'multiplier' => 1,
                    'unitAmount' => 0,
                    'total' => 0,
                    'linked_addon_code' => $tier['linked_addon_code'] ?? null,
                ];
                continue;
            }

            $unitAmount = $this->getPriceFromMap($tier['discount_amount_prices'] ?? null, $currency)
                ?? (float) ($tier['discount_amount'] ?? 0);

            $qualifying[] = [
                'id' => $tier['id'] ?? null,
                'code' => $tier['code'] ?? null,
                'name' => $tier['name'] ?? '',
                'ar_name' => $tier['ar_name'] ?? null,
                'type' => 'cash',
                'tierWeeks' => $tierWeeks,
                'multiplier' => $multiplier,
                'unitAmount' => $unitAmount,
                'total' => $unitAmount * $multiplier,
                'is_repeatable' => $isRepeatable,
                'linked_addon_code' => $tier['linked_addon_code'] ?? null,
            ];
        }

        return $qualifying;
    }

    /**
     * @param  array<string, mixed>  $params
     * @return array<string, mixed>
     */
    private function applyOptionalAddons(array $params): array
    {
        $selectedWeeks = max(1, (int) ($params['selectedWeeks'] ?? 1));
        $currency = strtoupper((string) ($params['currency'] ?? 'GBP'));
        $services = $params['optionalAddonServices'] ?? [];
        $selectedCodes = array_map(
            fn ($code) => strtolower(trim((string) $code)),
            $params['selectedAddonCodes'] ?? [],
        );
        $qualifying = $params['qualifyingTiers'] ?? [];

        $coveredAddonCodes = [];
        foreach ($qualifying as $tier) {
            $linked = $tier['linked_addon_code'] ?? null;
            if ($linked) {
                $coveredAddonCodes[strtolower((string) $linked)] = $tier;
            }
        }

        $lines = [];
        $addonsSubtotal = 0.0;

        foreach ($services as $service) {
            $code = strtolower(trim((string) ($service['code'] ?? '')));
            if ($code === '') {
                continue;
            }

            $listPrice = $this->getPriceFromMap($service['price_prices'] ?? null, $currency)
                ?? (float) ($service['price'] ?? 0);
            $isCovered = isset($coveredAddonCodes[$code]);
            $isSelected = in_array($code, $selectedCodes, true);
            $chargedAmount = (! $isCovered && $isSelected) ? $listPrice : 0.0;

            if ($chargedAmount > 0) {
                $addonsSubtotal += $chargedAmount;
            }

            $lines[] = [
                'key' => 'addon_' . $code,
                'code' => $code,
                'id' => $service['id'] ?? null,
                'label' => $service['name'] ?? '',
                'ar_label' => $service['ar_name'] ?? null,
                'listPrice' => $listPrice,
                'chargedAmount' => round($chargedAmount, 2),
                'selected' => $isSelected || $isCovered,
                'includedByTier' => $isCovered,
                'tierWeeks' => $isCovered ? (int) ($coveredAddonCodes[$code]['tierWeeks'] ?? 0) : null,
            ];
        }

        return [
            'lines' => $lines,
            'addonsSubtotal' => $addonsSubtotal,
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $tiers
     * @return array<string, mixed>|null
     */
    private function resolveNextPioneersTier(int $weeks, array $tiers): ?array
    {
        $selectedWeeks = max(1, $weeks);
        $upcoming = null;

        foreach ($tiers as $tier) {
            $minWeeks = (int) ($tier['weeks'] ?? 0);
            if ($selectedWeeks >= $minWeeks) {
                continue;
            }

            if ($upcoming === null || $minWeeks < (int) ($upcoming['weeks'] ?? PHP_INT_MAX)) {
                $upcoming = $tier;
            }
        }

        if ($upcoming === null) {
            return null;
        }

        return [
            'id' => $upcoming['id'] ?? null,
            'code' => $upcoming['code'] ?? null,
            'name' => $upcoming['name'] ?? '',
            'ar_name' => $upcoming['ar_name'] ?? null,
            'weeks' => (int) ($upcoming['weeks'] ?? 0),
            'weeks_needed' => max(0, (int) ($upcoming['weeks'] ?? 0) - $selectedWeeks),
        ];
    }

    private function normalizePioneersFreeFor(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $key = strtolower(trim((string) $value));

        return self::FREE_FOR_ALIASES[$key] ?? $key;
    }

    /**
     * Mandatory weekly course fee (sheet: weekly_fees), date-windowed and capped by upto_max.
     *
     * @param  array<string, mixed>  $course
     * @param  array<string, string>  $labels
     * @return array<string, mixed>|null
     */
    public function resolveMandatoryWeeklyFee(
        array $course,
        int $weeks,
        mixed $startDate,
        string $currency,
        array $labels = [],
    ): ?array {
        $unit = $this->getItemPrice($course, $currency, 'mandatory_weekly_fee', 'mandatory_weekly_prices');
        if ($unit <= 0) {
            return null;
        }

        $selectedWeeks = max(1, $weeks);
        $rangeStart = $course['weekly_start_date'] ?? null;
        $rangeEnd = $course['weekly_end_date'] ?? null;

        if ($rangeStart && $rangeEnd) {
            if (! $startDate) {
                return null;
            }
            $billableWeeks = $this->countOverlappingWeeks($startDate, $selectedWeeks, $rangeStart, $rangeEnd);
        } else {
            $billableWeeks = $selectedWeeks;
        }

        $uptoMax = isset($course['upto_max']) && $course['upto_max'] !== '' && $course['upto_max'] !== null
            ? (int) $course['upto_max']
            : null;
        if ($uptoMax !== null && $uptoMax > 0) {
            $billableWeeks = min($billableWeeks, $uptoMax);
        }

        if ($billableWeeks <= 0) {
            return null;
        }

        return [
            'key' => 'mandatory_weekly',
            'label' => $course['mandatory_weekly_fee_name']
                ?? ($labels['mandatory_weekly'] ?? 'Mandatory Weekly Fee'),
            'ar_label' => $course['mandatory_weekly_fee_name_ar'] ?? 'رسوم أسبوعية إلزامية',
            'unit' => $unit,
            'weeks' => $billableWeeks,
            'perWeek' => true,
            'total' => round($unit * $billableWeeks, 2),
        ];
    }

    public function countOverlappingWeeks(mixed $startDate, int $weeks, mixed $rangeStart, mixed $rangeEnd): int
    {
        $stayStart = $this->parseApiDate($startDate);
        $rangeFrom = $this->parseApiDate($rangeStart);
        $rangeTo = $this->parseApiDate($rangeEnd);

        if (! $stayStart || ! $rangeFrom || ! $rangeTo) {
            return 0;
        }

        $stayStart = $stayStart->setTime(0, 0, 0);
        $rangeFromDay = $rangeFrom->setTime(0, 0, 0);
        $rangeToDay = $rangeTo->setTime(23, 59, 59);

        $totalWeeks = max(1, $weeks);
        $count = 0;

        for ($i = 0; $i < $totalWeeks; $i++) {
            $weekStart = $stayStart->modify('+'.($i * 7).' days')->setTime(0, 0, 0);
            $weekEndExclusive = $weekStart->modify('+7 days');

            if ($weekStart <= $rangeToDay && $weekEndExclusive > $rangeFromDay) {
                $count++;
            }
        }

        return $count;
    }

    private function parseApiDate(mixed $value): ?\DateTimeImmutable
    {
        if ($value instanceof \DateTimeInterface) {
            return \DateTimeImmutable::createFromInterface($value)->setTime(0, 0, 0);
        }

        if (! $value) {
            return null;
        }

        $raw = trim((string) $value);
        // Accept full timestamps from Eloquent casts ("2026-08-31 00:00:00").
        if (preg_match('/^\d{4}-\d{2}-\d{2}/', $raw, $matches) === 1) {
            $raw = substr($raw, 0, 10);
        }

        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $raw);

        return $date ?: null;
    }

    /**
     * Free Material Fees covers one-time material_books and weekly "Materials Fee"
     * lines (often stored as mandatory_weekly with a materials label).
     *
     * @param  array<string, mixed>  $fee
     */
    public function isMaterialBooksFee(array $fee): bool
    {
        if (($fee['key'] ?? '') === 'material_books' || ($fee['materialWaiver'] ?? false)) {
            return true;
        }

        $haystack = trim(($fee['label'] ?? '').' '.($fee['ar_label'] ?? '').' '.($fee['key'] ?? ''));

        return (bool) preg_match('/material|books|مواد|كتب/ui', $haystack);
    }
}
