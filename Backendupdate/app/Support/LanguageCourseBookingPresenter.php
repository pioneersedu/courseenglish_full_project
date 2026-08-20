<?php

namespace App\Support;

use App\Models\BankAccount;
use App\Models\LanguageCourseBooking;
use App\Models\LanguageSchoolInsurance;
use App\Services\LanguageCourse\LanguageCoursePricingService;

class LanguageCourseBookingPresenter
{
    public function __construct(
        private readonly CourseEnglishApiSupport $support,
    ) {
    }

    public function summary(LanguageCourseBooking $booking): ?array
    {
        $detail = $this->detail($booking);

        if (! $detail) {
            return null;
        }

        unset($detail['pricing'], $detail['services'], $detail['payment_banks']);

        return $detail;
    }

    public function detail(LanguageCourseBooking $booking): ?array
    {
        $booking->loadMissing([
            'school',
            'course.branch.city.country',
            'accommodation.type',
            'accommodation.bedroomType',
            'accommodation.bathroomType',
            'accommodation.mealPlan',
            'pickup',
        ]);

        $coursePayload = $this->support
            ->coursePayload('language_courses', $booking->course) ?? [];

        if (! $coursePayload && ! $booking->course) {
            return null;
        }

        $school = $booking->school;
        $currency = strtoupper((string) $booking->display_currency);
        $pricing = is_array($booking->pricing_snapshot) ? $booking->pricing_snapshot : [];
        $pricing = $this->enrichPricingPromoNames($booking, $pricing);
        $selection = is_array($booking->selection_snapshot) ? $booking->selection_snapshot : [];

        $accommodation = null;
        if ($booking->accommodation) {
            $accCard = $this->support->accommodationCard($booking->accommodation);
            $accommodation = [
                'id' => $accCard['id'] ?? null,
                'name' => $accCard['name'] ?? null,
                'ar_name' => $accCard['ar_name'] ?? null,
                'type' => $accCard['type'] ?? null,
                'type_ar' => $accCard['type_ar'] ?? null,
                'bedroom_type' => $accCard['bedroom_type'] ?? null,
                'bedroom_type_ar' => $accCard['bedroom_type_ar'] ?? null,
                'bathroom_type' => $accCard['bathroom_type'] ?? null,
                'bathroom_type_ar' => $accCard['bathroom_type_ar'] ?? null,
                'meal_plan' => $accCard['meal_plan'] ?? null,
                'meal_plan_ar' => $accCard['meal_plan_ar'] ?? null,
                'features' => $accCard['features'] ?? [],
                'features_ar' => array_values(array_filter([
                    $accCard['bedroom_type_ar'] ?? $accCard['bedroom_type'] ?? null,
                    $accCard['bathroom_type_ar'] ?? $accCard['bathroom_type'] ?? null,
                    $accCard['meal_plan_ar'] ?? $accCard['meal_plan'] ?? null,
                ])),
                'total' => (float) ($pricing['accPrice'] ?? $booking->accommodation_total ?? 0),
            ];
        }

        $pickup = null;
        if ($booking->pickup) {
            $pickupCard = $this->support->pickupCard($booking->pickup);
            $pickup = [
                'id' => $pickupCard['id'] ?? null,
                'name' => $pickupCard['name'] ?? null,
                'ar_name' => $pickupCard['ar_name'] ?? null,
                'total' => (float) ($pricing['pickupTotal'] ?? $booking->pickup_fee ?? 0),
                'waived' => (bool) $booking->pickup_waived,
            ];
        }

        $insurances = [];
        $insuranceIds = array_values(array_map('intval', $booking->insurance_ids ?? []));
        if ($insuranceIds) {
            LanguageSchoolInsurance::query()
                ->whereIn('id', $insuranceIds)
                ->get()
                ->each(function (LanguageSchoolInsurance $insurance) use (&$insurances) {
                    $card = $this->support->insuranceCard($insurance);
                    $insurances[] = [
                        'id' => $card['id'] ?? null,
                        'name' => $card['name'] ?? 'Insurance',
                        'ar_name' => $card['ar_name'] ?? 'التأمين',
                    ];
                });
        }

        $services = [];
        if ($pickup) {
            $services[] = [
                'key' => 'pickup',
                'name' => 'Airport Pickup',
                'ar_name' => 'الاستقبال من المطار',
                'detail' => $pickup['name'],
                'ar_detail' => $pickup['ar_name'] ?? $pickup['name'],
            ];
        }
        foreach ($insurances as $insurance) {
            $services[] = [
                'key' => 'insurance_' . ($insurance['id'] ?? ''),
                'name' => $insurance['name'] ?? 'Insurance',
                'ar_name' => $insurance['ar_name'] ?? 'التأمين',
                'detail' => null,
                'ar_detail' => null,
            ];
        }

        $feeLines = $this->buildFeeLines($booking, $pricing, $currency);
        $discountLines = $this->buildDiscountLines($booking, $pricing);
        $totalDiscount = round(abs(array_sum(array_map(
            fn (array $line) => (float) ($line['amount'] ?? 0),
            array_filter($discountLines, fn (array $line) => empty($line['is_summary'])),
        ))), 2);

        // Older bookings may have missed seasonal supplements due to DateTimeImmutable overlap bugs.
        $supplementFeeTotal = round(array_sum(array_map(
            static fn (array $line) => (float) ($line['amount'] ?? 0),
            array_filter(
                $feeLines,
                static fn (array $line) => in_array((string) ($line['key'] ?? ''), ['summer', 'winter', 'other', 'under_18', 'acc_supplement', 'acc_supplements'], true)
                    || str_contains(strtolower((string) ($line['label'] ?? '')), 'supplement'),
            ),
        )), 2);
        $storedSupplementTotal = round((float) ($booking->acc_supplements_total ?? 0) + (float) ($booking->other_supplements_total ?? 0), 2);
        $missingSupplementTotal = max(0, round($supplementFeeTotal - $storedSupplementTotal, 2));
        $finalTotal = round((float) $booking->total_amount + $missingSupplementTotal, 2);

        return [
            'id' => $booking->id,
            'booking_id' => $booking->reference_no,
            'reference_no' => $booking->reference_no,
            'status' => $booking->status,
            'course_type' => 'language_courses',
            'school_name' => $coursePayload['school_name'] ?? $school?->name_en,
            'school_ar_name' => $coursePayload['school_ar_name'] ?? $school?->name_ar,
            'course_name' => $coursePayload['name'] ?? $booking->course?->course_name_from_school,
            'course_ar_name' => $coursePayload['ar_name'] ?? $booking->course?->course_name_from_school_ar,
            'course_type_name' => $coursePayload['course_type'] ?? null,
            'course_type_ar_name' => $coursePayload['course_type_ar'] ?? null,
            'country_name' => $coursePayload['country_name'] ?? null,
            'country_ar_name' => $coursePayload['country_ar_name'] ?? null,
            'country_flag' => $coursePayload['flag'] ?? null,
            'city_name' => $coursePayload['city_name'] ?? null,
            'city_ar_name' => $coursePayload['city_ar_name'] ?? null,
            'start_date' => optional($booking->start_date)->format('Y-m-d'),
            'weeks' => $booking->weeks,
            'final_price' => $finalTotal,
            'original_price' => (float) ($pricing['compareSubtotal'] ?? $booking->subtotal) + $missingSupplementTotal,
            'subtotal' => (float) $booking->subtotal + $missingSupplementTotal,
            'compare_subtotal' => (float) ($pricing['compareSubtotal'] ?? $booking->subtotal) + $missingSupplementTotal,
            'total' => $finalTotal,
            'total_discount' => $totalDiscount,
            'currency' => $currency,
            'rating' => $coursePayload['rating'] ?? 4,
            'course_image' => $coursePayload['image'] ?? ($coursePayload['logo'] ?? null),
            'school_logo' => $coursePayload['logo'] ?? $this->support->toPublicUrl($school?->logo_url),
            'created_at' => optional($booking->created_at)->toIso8601String(),
            'student_name' => $booking->contact_name,
            'student_email' => $booking->contact_email,
            'student_phone' => $booking->contact_phone,
            'contact_whatsapp' => $booking->contact_whatsapp ?: $booking->contact_phone,
            'accommodation' => $accommodation,
            'pickup' => $pickup,
            'insurances' => $insurances,
            'services' => $services,
            'selection' => $selection,
            'pricing' => $pricing,
            'fee_lines' => $feeLines,
            'discount_lines' => $discountLines,
            'payment_banks' => $this->paymentBanks(),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildFeeLines(LanguageCourseBooking $booking, array $pricing, string $currency): array
    {
        $weeks = (int) $booking->weeks;
        $lines = [];

        $courseName = $booking->course?->course_name_from_school;
        $courseArName = $booking->course?->course_name_from_school_ar;

        $courseTotal = (float) ($pricing['courseTotal'] ?? $booking->course_total ?? 0);
        if ($courseTotal > 0) {
            $baseCourseLabel = $courseName ?: 'General English Course';
            $baseCourseArLabel = $courseArName ?: 'دورة لغة إنجليزية عامة';
            [$courseDetail, $courseArDetail] = $this->formatCourseStudyDetail($booking);
            $lines[] = [
                'key' => 'course',
                'label' => "{$baseCourseLabel} ({$weeks} weeks)",
                'ar_label' => "{$baseCourseArLabel} ({$weeks} أسبوع)",
                'detail' => $courseDetail,
                'ar_detail' => $courseArDetail,
                'amount' => $courseTotal,
            ];
        }

        $accGross = (float) ($pricing['accTotal'] ?? $booking->accommodation_original ?? 0);
        $accNet = (float) ($pricing['accPrice'] ?? $booking->accommodation_total ?? 0);
        $accWaived = (bool) ($pricing['accWaived'] ?? $booking->accommodation_waived ?? false);
        $accOriginal = (float) ($pricing['accOriginalTotal'] ?? $booking->accommodation_original ?? $accGross);
        $accPromoDiscount = (float) ($pricing['accommodationDiscountAmount'] ?? $booking->accommodation_discount_amount ?? 0);
        $accDisplay = $accWaived
            ? $accOriginal
            : ($accPromoDiscount > 0 ? $accGross : $accNet);

        if ($accDisplay > 0) {
            $accName = $booking->accommodation?->name;
            $accArName = $booking->accommodation?->name_ar;
            $baseAccLabel = $accName ?: 'Homestay Accommodation';
            $baseAccArLabel = $accArName ?: 'إقامة مع عائلة';
            [$accDetail, $accArDetail] = $this->formatAccommodationStayDetail($booking);
            $lines[] = [
                'key' => 'accommodation',
                'label' => "{$baseAccLabel} ({$weeks} weeks)",
                'ar_label' => "{$baseAccArLabel} ({$weeks} أسبوع)",
                'detail' => $accDetail,
                'ar_detail' => $accArDetail,
                'amount' => $accDisplay,
                'waived' => $accWaived,
                'original_amount' => $accWaived ? $accOriginal : null,
            ];
        }

        foreach ($pricing['oneTimeFees'] ?? [] as $fee) {
            $waived = (bool) ($fee['waived'] ?? false);
            $total = (float) ($waived
                ? ($fee['originalTotal'] ?? $fee['total'] ?? 0)
                : ($fee['total'] ?? 0));
            if ($total <= 0) {
                continue;
            }
            $baseLabel = $fee['label'] ?? 'Fee';
            $baseArLabel = $fee['ar_label'] ?? ($fee['label'] ?? 'Fee');
            $feeWeeks = ! empty($fee['perWeek']) && ! empty($fee['weeks']) ? (int) $fee['weeks'] : null;
            if ($feeWeeks && $feeWeeks > 0) {
                $baseLabel = "{$baseLabel} ({$feeWeeks} weeks)";
                $baseArLabel = "{$baseArLabel} ({$feeWeeks} أسبوع)";
            }
            $key = $fee['key'] ?? 'fee';
            if ($waived && $this->isMaterialBooksFeeLine($fee)) {
                $key = 'material_books';
            }
            $lines[] = [
                'key' => $key,
                'label' => $baseLabel,
                'ar_label' => $baseArLabel,
                'detail' => null,
                'ar_detail' => null,
                'amount' => $total,
                'waived' => $waived,
                'free_with_discount' => $waived,
                'original_amount' => $waived ? $total : null,
            ];
        }

        $pickupOriginal = (float) ($pricing['pickupOriginalTotal'] ?? $booking->pickup_original ?? 0);
        $pickupWaived = (bool) ($pricing['pickupWaived'] ?? $booking->pickup_waived ?? false);
        if ($pickupOriginal > 0 && $booking->pickup) {
            $lines[] = [
                'key' => 'pickup',
                'label' => $booking->pickup->pickup_location ?: 'Airport Pickup',
                'ar_label' => $booking->pickup->pickup_location ?: 'الاستقبال من المطار',
                'detail' => null,
                'ar_detail' => null,
                'amount' => $pickupOriginal,
                'waived' => $pickupWaived,
                'free_with_discount' => $pickupWaived,
                'original_amount' => $pickupWaived ? $pickupOriginal : null,
            ];
        }

        foreach ($pricing['insuranceLines'] ?? [] as $line) {
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $lines[] = [
                'key' => $line['key'] ?? 'insurance',
                'label' => $line['label'] ?? 'Insurance',
                'ar_label' => $line['ar_label'] ?? ($line['label'] ?? 'Insurance'),
                'detail' => null,
                'ar_detail' => null,
                'amount' => $total,
            ];
        }

        foreach ($this->resolveAccSupplementLines($booking, $pricing) as $line) {
            $lines[] = $line;
        }

        foreach ($this->resolveOtherSupplementLines($pricing) as $line) {
            $lines[] = $line;
        }

        foreach ($pricing['addonLines'] ?? [] as $line) {
            $charged = (float) ($line['chargedAmount'] ?? 0);
            if ($charged <= 0) {
                continue;
            }
            $lines[] = [
                'key' => $line['key'] ?? 'addon',
                'label' => $line['label'] ?? 'Add-on',
                'ar_label' => $line['ar_label'] ?? ($line['label'] ?? 'Add-on'),
                'detail' => null,
                'ar_detail' => null,
                'amount' => $charged,
            ];
        }

        return $lines;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildDiscountLines(LanguageCourseBooking $booking, array $pricing): array
    {
        $lines = [];

        $courseDiscount = (float) ($pricing['courseDiscountAmount'] ?? $booking->course_discount_amount ?? 0);
        if ($courseDiscount > 0) {
            $courseLabel = $this->formatSchoolPromoLabel(
                $pricing['courseDiscountName'] ?? null,
                $pricing['courseDiscountType'] ?? $booking->course_discount_type,
                (float) ($pricing['courseDiscountPercent'] ?? $booking->course_discount_percent ?? 0),
                'English Course Discount',
            );
            $lines[] = [
                'key' => 'course_discount',
                'label' => $courseLabel,
                'ar_label' => $courseLabel,
                'amount' => -1 * $courseDiscount,
            ];
        }

        $accDiscount = (float) ($pricing['accommodationDiscountAmount'] ?? $booking->accommodation_discount_amount ?? 0);
        if ($accDiscount > 0) {
            $accLabel = $this->formatSchoolPromoLabel(
                $pricing['accommodationDiscountName'] ?? null,
                $pricing['accommodationDiscountType'] ?? $booking->accommodation_discount_type,
                (float) ($pricing['accommodationDiscountPercent'] ?? $booking->accommodation_discount_percent ?? 0),
                'Accommodation Discount',
            );
            $lines[] = [
                'key' => 'accommodation_discount',
                'label' => $accLabel,
                'ar_label' => $accLabel,
                'amount' => -1 * $accDiscount,
            ];
        }

        foreach ($pricing['pioneersCashLines'] ?? [] as $line) {
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $lines[] = [
                'key' => 'pioneers_' . ($line['key'] ?? 'cash'),
                'label' => $line['label'] ?? 'Pioneers Discount',
                'ar_label' => $line['ar_label'] ?? 'خصم Pioneers',
                'amount' => -1 * $total,
            ];
        }

        foreach ($pricing['pioneersWaiverLines'] ?? [] as $line) {
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $freeFor = $line['freeFor'] ?? null;
            // Material / pickup / free-accommodation waivers are shown inline on the fee row.
            if (in_array($freeFor, ['material_books', 'pickup', 'accommodation'], true)) {
                continue;
            }
            $lines[] = [
                'key' => 'pioneers_waiver_' . ($line['key'] ?? ($freeFor ?: 'waiver')),
                'label' => $line['label'] ?? 'Discount',
                'ar_label' => $line['ar_label'] ?? 'خصم',
                'amount' => -1 * $total,
                'freeFor' => $freeFor,
            ];
        }

        $lines = $this->appendLegacyWaiverDiscountLines($booking, $pricing, $lines);
        $lines = array_values(array_filter(
            $lines,
            static fn (array $line) => ! in_array($line['freeFor'] ?? null, ['material_books', 'pickup', 'accommodation'], true),
        ));

        $referralDiscount = (float) ($pricing['referralDiscountAmount'] ?? $booking->referral_discount_amount ?? 0);
        if ($referralDiscount > 0) {
            $lines[] = [
                'key' => 'referral_discount',
                'label' => 'Referral Discount',
                'ar_label' => 'خصم الإحالة',
                'amount' => -1 * $referralDiscount,
            ];
        }

        $pioneersWaiverTotal = round(array_sum(array_map(
            fn (array $line) => abs((float) ($line['amount'] ?? 0)),
            array_filter($lines, fn (array $line) => str_starts_with((string) ($line['key'] ?? ''), 'pioneers_waiver_')),
        )), 2);

        $totalDiscount = round(
            (float) ($booking->course_discount_amount ?? 0)
            + (float) ($booking->accommodation_discount_amount ?? 0)
            + (float) ($booking->pioneers_discount_total ?? 0)
            + (float) ($booking->referral_discount_amount ?? 0)
            + $pioneersWaiverTotal,
            2,
        );

        if ($totalDiscount > 0 && count($lines) > 1) {
            $lines[] = [
                'key' => 'total_discount',
                'label' => 'Total Discount',
                'ar_label' => 'اجمالي الخصم',
                'amount' => -1 * $totalDiscount,
                'is_summary' => true,
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $pricing
     */
    private function resolveMaterialBooksFeeAmount(LanguageCourseBooking $booking, array $pricing): float
    {
        $total = 0.0;

        foreach ($this->buildFeeLines($booking, $pricing, '') as $line) {
            if (($line['key'] ?? '') === 'material_books' || $this->isMaterialBooksFeeLine($line)) {
                $total += (float) ($line['amount'] ?? 0);
            }
        }

        if ($total > 0) {
            return $total;
        }

        foreach ($pricing['oneTimeFees'] ?? [] as $fee) {
            if (! $this->isMaterialBooksFeeLine($fee)) {
                continue;
            }

            $amount = (float) (($fee['waived'] ?? false)
                ? ($fee['originalTotal'] ?? $fee['total'] ?? 0)
                : ($fee['total'] ?? 0));

            if ($amount > 0) {
                $total += $amount;
            }
        }

        return $total;
    }

    /** @param  array<string, mixed>  $fee */
    private function isMaterialBooksFeeLine(array $fee): bool
    {
        return app(LanguageCoursePricingService::class)->isMaterialBooksFee($fee);
    }

    /**
     * Backfill waiver discount rows for bookings saved before pioneersWaiverLines existed in pricing snapshots.
     *
     * @param  list<array<string, mixed>>  $lines
     * @return list<array<string, mixed>>
     */
    private function appendLegacyWaiverDiscountLines(LanguageCourseBooking $booking, array $pricing, array $lines): array
    {
        if ($booking->pickup_waived) {
            $pickupOriginal = (float) ($pricing['pickupOriginalTotal'] ?? $booking->pickup_original ?? 0);
            $hasPickupWaiver = collect($lines)->contains(
                fn (array $line) => ($line['freeFor'] ?? null) === 'pickup'
                    || str_contains((string) ($line['key'] ?? ''), 'pickup'),
            );

            if ($pickupOriginal > 0 && ! $hasPickupWaiver) {
                $pickupFreeLine = collect($pricing['pioneersFreeLines'] ?? [])
                    ->first(fn (array $line) => ($line['freeFor'] ?? null) === 'pickup');

                $lines[] = [
                    'key' => 'pioneers_waiver_pickup',
                    'label' => $pickupFreeLine['label'] ?? 'Free Airport Pickup',
                    'ar_label' => $pickupFreeLine['ar_label'] ?? 'استقبال مجاني من المطار',
                    'amount' => -1 * $pickupOriginal,
                    'freeFor' => 'pickup',
                ];
            }
        } elseif ($booking->pickup_id) {
            $pickupOriginal = (float) ($pricing['pickupOriginalTotal'] ?? $booking->pickup_original ?? 0);
            $hasPickupWaiver = collect($lines)->contains(
                fn (array $line) => ($line['freeFor'] ?? null) === 'pickup'
                    || str_contains((string) ($line['key'] ?? ''), 'pickup'),
            );
            $pickupFreeLine = collect($pricing['pioneersFreeLines'] ?? [])
                ->first(fn (array $line) => ($line['freeFor'] ?? null) === 'pickup');
            $qualifiesByWeeks = (int) $booking->weeks >= 20;

            if ($pickupOriginal > 0 && ! $hasPickupWaiver && ($pickupFreeLine || $qualifiesByWeeks)) {
                $lines[] = [
                    'key' => 'pioneers_waiver_pickup',
                    'label' => $pickupFreeLine['label'] ?? 'Free Airport Pickup',
                    'ar_label' => $pickupFreeLine['ar_label'] ?? 'استقبال مجاني من المطار',
                    'amount' => -1 * $pickupOriginal,
                    'freeFor' => 'pickup',
                ];
            }
        }

        $materialOriginal = $this->resolveMaterialBooksFeeAmount($booking, $pricing);
        if ($materialOriginal > 0) {
            $hasMaterialWaiver = collect($lines)->contains(
                fn (array $line) => ($line['freeFor'] ?? null) === 'material_books'
                    || str_contains((string) ($line['key'] ?? ''), 'material'),
            );
            $materialFreeLine = collect($pricing['pioneersFreeLines'] ?? [])
                ->first(fn (array $line) => ($line['freeFor'] ?? null) === 'material_books');
            $materialWaivedInPricing = collect($pricing['oneTimeFees'] ?? [])
                ->contains(fn (array $fee) => ($fee['key'] ?? '') === 'material_books' && ($fee['waived'] ?? false));
            $qualifiesMaterialByWeeks = (int) $booking->weeks >= 12;

            if (! $hasMaterialWaiver && ($materialFreeLine || $materialWaivedInPricing || $qualifiesMaterialByWeeks)) {
                $lines[] = [
                    'key' => 'pioneers_waiver_material_books',
                    'label' => $materialFreeLine['label'] ?? 'Free Material Fees',
                    'ar_label' => $materialFreeLine['ar_label'] ?? 'رسوم المواد مجاناً',
                    'amount' => -1 * $materialOriginal,
                    'freeFor' => 'material_books',
                ];
            }
        }

        if ($booking->accommodation_waived) {
            $accOriginal = (float) ($pricing['accOriginalTotal'] ?? $booking->accommodation_original ?? 0);
            $hasAccWaiver = collect($lines)->contains(
                fn (array $line) => ($line['freeFor'] ?? null) === 'accommodation'
                    || str_contains((string) ($line['key'] ?? ''), 'accommodation'),
            );

            if ($accOriginal > 0 && ! $hasAccWaiver) {
                $accFreeLine = collect($pricing['pioneersFreeLines'] ?? [])
                    ->first(fn (array $line) => ($line['freeFor'] ?? null) === 'accommodation');

                $lines[] = [
                    'key' => 'pioneers_waiver_accommodation',
                    'label' => $accFreeLine['label'] ?? 'Free Accommodation',
                    'ar_label' => $accFreeLine['ar_label'] ?? 'سكن مجاني',
                    'amount' => -1 * $accOriginal,
                    'freeFor' => 'accommodation',
                ];
            }
        }

        return $lines;
    }

    public function schoolDetail(LanguageCourseBooking $booking): ?array
    {
        $detail = $this->detail($booking);
        if (! $detail) {
            return null;
        }

        $pricing = is_array($booking->pricing_snapshot) ? $booking->pricing_snapshot : [];
        $detail['fee_lines'] = $this->buildSchoolFeeLines($booking, $pricing);
        $detail['discount_lines'] = $this->buildSchoolDiscountLines($booking);
        $schoolTotal = round(array_sum(array_column($detail['fee_lines'], 'amount'))
            + array_sum(array_column($detail['discount_lines'], 'amount')), 2);
        $detail['final_price'] = max(0, $schoolTotal);
        $detail['total'] = $detail['final_price'];
        $detail['total_discount'] = abs(
            (float) ($booking->course_discount_amount ?? 0)
            + (float) ($booking->accommodation_discount_amount ?? 0)
        );
        $detail['copy_label'] = 'School Copy';
        $detail['payment_banks'] = [];

        return $detail;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSchoolFeeLines(LanguageCourseBooking $booking, array $pricing): array
    {
        $weeks = (int) $booking->weeks;
        $lines = [];

        if ((float) $booking->course_total > 0) {
            $baseCourseLabel = $booking->course?->course_name_from_school ?: 'Course';
            [$courseDetail] = $this->formatCourseStudyDetail($booking);
            $lines[] = [
                'label' => "{$baseCourseLabel} ({$weeks} weeks)",
                'detail' => $courseDetail,
                'amount' => (float) $booking->course_total,
            ];
        }

        // School copy shows gross accommodation when a school promo discount applies.
        $accDiscount = (float) ($booking->accommodation_discount_amount ?? $pricing['accommodationDiscountAmount'] ?? 0);
        $accGross = (float) ($pricing['accTotal'] ?? $booking->accommodation_total ?? 0);
        $accAmount = (float) ($booking->accommodation_waived
            ? ($booking->accommodation_original ?? $pricing['accOriginalTotal'] ?? $accGross)
            : ($accDiscount > 0 ? $accGross : ($booking->accommodation_total ?? $accGross)));
        if ($accAmount > 0) {
            $baseAccLabel = $booking->accommodation?->name ?: 'Accommodation';
            [$accDetail] = $this->formatAccommodationStayDetail($booking);
            $lines[] = [
                'key' => 'accommodation',
                'label' => "{$baseAccLabel} ({$weeks} weeks)",
                'detail' => $accDetail,
                'amount' => $accAmount,
            ];
        }

        foreach ($pricing['oneTimeFees'] ?? [] as $fee) {
            $total = (float) (($fee['waived'] ?? false)
                ? ($fee['originalTotal'] ?? $fee['total'] ?? 0)
                : ($fee['total'] ?? 0));
            if ($total <= 0) {
                continue;
            }
            $baseLabel = $fee['label'] ?? 'Fee';
            $feeWeeks = ! empty($fee['perWeek']) && ! empty($fee['weeks']) ? (int) $fee['weeks'] : null;
            if ($feeWeeks && $feeWeeks > 0) {
                $baseLabel = "{$baseLabel} ({$feeWeeks} weeks)";
            }
            $lines[] = [
                'label' => $baseLabel,
                'ar_label' => $fee['ar_label'] ?? ($fee['label'] ?? 'Fee'),
                'detail' => null,
                'amount' => $total,
            ];
        }

        $pickupAmount = (float) ($booking->pickup_waived
            ? ($booking->pickup_original ?? $pricing['pickupOriginalTotal'] ?? 0)
            : ($booking->pickup_fee ?? 0));
        if ($pickupAmount > 0) {
            $lines[] = [
                'label' => 'Airport Pickup',
                'detail' => $booking->pickup?->pickup_location,
                'amount' => $pickupAmount,
            ];
        }

        foreach ($pricing['insuranceLines'] ?? [] as $line) {
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $lines[] = [
                'key' => $line['key'] ?? 'insurance',
                'label' => $line['label'] ?? 'Insurance',
                'detail' => null,
                'amount' => $total,
            ];
        }

        $accSupplementLines = $this->resolveAccSupplementLines($booking, $pricing);
        foreach ($accSupplementLines as $line) {
            $lines[] = $line;
        }
        if ($accSupplementLines === [] && (float) $booking->acc_supplements_total > 0) {
            $lines[] = [
                'key' => 'acc_supplements',
                'label' => 'Accommodation supplements',
                'detail' => null,
                'amount' => (float) $booking->acc_supplements_total,
            ];
        }

        $otherSupplementLines = $this->resolveOtherSupplementLines($pricing);
        foreach ($otherSupplementLines as $line) {
            $lines[] = $line;
        }
        if ($otherSupplementLines === [] && (float) $booking->other_supplements_total > 0) {
            $lines[] = [
                'key' => 'other_supplements',
                'label' => 'Other supplements',
                'detail' => null,
                'amount' => (float) $booking->other_supplements_total,
            ];
        }

        return $lines;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSchoolDiscountLines(LanguageCourseBooking $booking): array
    {
        $pricing = is_array($booking->pricing_snapshot) ? $booking->pricing_snapshot : [];
        $pricing = $this->enrichPricingPromoNames($booking, $pricing);
        $lines = [];
        $courseDiscount = (float) ($booking->course_discount_amount ?? 0);
        if ($courseDiscount > 0) {
            $lines[] = [
                'label' => $this->formatSchoolPromoLabel(
                    $pricing['courseDiscountName'] ?? null,
                    $pricing['courseDiscountType'] ?? $booking->course_discount_type,
                    (float) ($pricing['courseDiscountPercent'] ?? $booking->course_discount_percent ?? 0),
                    'Course promotion discount',
                ),
                'amount' => -1 * $courseDiscount,
            ];
        }

        $accDiscount = (float) ($booking->accommodation_discount_amount ?? 0);
        if ($accDiscount > 0) {
            $lines[] = [
                'label' => $this->formatSchoolPromoLabel(
                    $pricing['accommodationDiscountName'] ?? null,
                    $pricing['accommodationDiscountType'] ?? $booking->accommodation_discount_type,
                    (float) ($pricing['accommodationDiscountPercent'] ?? $booking->accommodation_discount_percent ?? 0),
                    'Accommodation promotion discount',
                ),
                'amount' => -1 * $accDiscount,
            ];
        }

        return $lines;
    }

    /**
     * Fill promo names for older bookings that predate courseDiscountName in the snapshot.
     *
     * @param  array<string, mixed>  $pricing
     * @return array<string, mixed>
     */
    private function enrichPricingPromoNames(LanguageCourseBooking $booking, array $pricing): array
    {
        $catalog = app(PromotionCatalog::class);

        $courseAmount = (float) ($pricing['courseDiscountAmount'] ?? $booking->course_discount_amount ?? 0);
        if ($courseAmount > 0 && blank($pricing['courseDiscountName'] ?? null)) {
            $branchId = (int) ($booking->course?->branch_id ?? 0);
            if ($branchId > 0) {
                $promo = $catalog->branchCoursePromotionForBranchId($branchId);
                if (filled($promo['name'] ?? null)) {
                    $pricing['courseDiscountName'] = trim((string) $promo['name']);
                }
            }
        }

        $accAmount = (float) ($pricing['accommodationDiscountAmount'] ?? $booking->accommodation_discount_amount ?? 0);
        if ($accAmount > 0 && blank($pricing['accommodationDiscountName'] ?? null)) {
            $accId = (int) ($booking->accommodation_id ?? $booking->accommodation?->id ?? 0);
            if ($accId > 0) {
                $promo = $catalog->accommodationPromotionForId($accId);
                if (filled($promo['name'] ?? null)) {
                    $pricing['accommodationDiscountName'] = trim((string) $promo['name']);
                }
            }
        }

        return $pricing;
    }

    /**
     * Admin promo name + percentage/flat for invoice lines.
     * Example: "Special Discount 20%" or "Q3 Tuition Discount UK flat".
     */
    private function formatSchoolPromoLabel(
        ?string $name,
        ?string $type,
        float $percent,
        string $fallback,
    ): string {
        $base = trim((string) ($name ?: $fallback));
        $normalizedType = strtolower(trim((string) $type));

        if (in_array($normalizedType, ['percentage', 'percent', '%'], true) || ($percent > 0 && $normalizedType !== 'flat')) {
            if ($percent > 0) {
                $pct = rtrim(rtrim(number_format($percent, 2, '.', ''), '0'), '.');

                return "{$base} {$pct}%";
            }
        }

        if ($normalizedType === 'flat') {
            return "{$base} flat";
        }

        return $base;
    }

    /**
     * @return array{0: ?string, 1: ?string}
     */
    private function formatCourseStudyDetail(LanguageCourseBooking $booking): array
    {
        $course = $booking->course;
        if (! $course) {
            return [null, null];
        }

        $lessons = $course->lessons_per_week !== null ? (int) $course->lessons_per_week : null;
        $hoursRaw = $course->hours_per_week;
        $hours = $hoursRaw !== null && $hoursRaw !== ''
            ? rtrim(rtrim(number_format((float) $hoursRaw, 2, '.', ''), '0'), '.')
            : null;

        $parts = [];
        $partsAr = [];
        if ($lessons !== null && $lessons > 0) {
            $parts[] = "{$lessons} lessons/week";
            $partsAr[] = "{$lessons} درس/أسبوع";
        }
        if ($hours !== null && $hours !== '' && (float) $hours > 0) {
            $parts[] = "{$hours} hours/week";
            $partsAr[] = "{$hours} ساعة/أسبوع";
        }

        if ($parts === []) {
            return ['20 lessons/week-15 hours/week', '20 درس/أسبوع - 15 ساعة/أسبوع'];
        }

        return [implode('-', $parts), implode(' - ', $partsAr)];
    }

    /**
     * @return array{0: ?string, 1: ?string}
     */
    private function formatAccommodationStayDetail(LanguageCourseBooking $booking): array
    {
        $acc = $booking->accommodation;
        if (! $acc) {
            return [null, null];
        }

        $enParts = array_values(array_filter([
            $acc->mealPlan?->name_en,
            $acc->bedroomType?->name_en,
            $acc->bathroomType?->name_en,
        ], fn ($v) => filled($v)));

        $arParts = array_values(array_filter([
            $acc->mealPlan?->name_ar,
            $acc->bedroomType?->name_ar,
            $acc->bathroomType?->name_ar,
        ], fn ($v) => filled($v)));

        $normalize = static function (array $parts): ?string {
            if ($parts === []) {
                return null;
            }

            return implode('-', array_map(
                static fn ($part) => mb_strtolower(trim((string) $part)),
                $parts,
            ));
        };

        return [$normalize($enParts), $normalize($arParts) ?? $normalize($enParts)];
    }

    /**
     * Itemized accommodation supplements (summer/winter/under-18/etc).
     * Rebuilds from the accommodation card when the pricing snapshot omitted them.
     *
     * @param  array<string, mixed>  $pricing
     * @return list<array<string, mixed>>
     */
    private function resolveAccSupplementLines(LanguageCourseBooking $booking, array $pricing): array
    {
        $raw = $pricing['accSupplements'] ?? [];
        if (! is_array($raw) || $raw === []) {
            $raw = $this->rebuildAccSupplementsFromAccommodation($booking, $pricing);
        }

        $lines = [];
        foreach ($raw as $line) {
            if (! is_array($line)) {
                continue;
            }
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $key = $line['key'] ?? 'acc_supplement';
            $suppWeeks = (int) ($line['weeks'] ?? 0);
            $baseLabel = $line['label'] ?? 'Supplement';
            $baseArLabel = $line['ar_label'] ?? ($line['label'] ?? 'Supplement');
            if ($suppWeeks > 0) {
                $baseLabel = "{$baseLabel} ({$suppWeeks} weeks)";
                $baseArLabel = "{$baseArLabel} ({$suppWeeks} أسبوع)";
            }
            [$suppDetail, $suppArDetail] = $this->formatAccSupplementDetail($booking, $line);
            $lines[] = [
                'key' => $key,
                'label' => $baseLabel,
                'ar_label' => $baseArLabel,
                'detail' => $suppDetail,
                'ar_detail' => $suppArDetail,
                'amount' => $total,
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $pricing
     * @return list<array<string, mixed>>
     */
    private function resolveOtherSupplementLines(array $pricing): array
    {
        $lines = [];
        foreach ($pricing['supplementLines'] ?? [] as $line) {
            if (! is_array($line)) {
                continue;
            }
            $total = (float) ($line['total'] ?? 0);
            if ($total <= 0) {
                continue;
            }
            $lines[] = [
                'key' => $line['key'] ?? 'supplement',
                'label' => $line['label'] ?? 'Supplement',
                'ar_label' => $line['ar_label'] ?? ($line['label'] ?? 'Supplement'),
                'detail' => null,
                'ar_detail' => null,
                'amount' => $total,
            ];
        }

        return $lines;
    }

    /**
     * @param  array<string, mixed>  $pricing
     * @return list<array<string, mixed>>
     */
    private function rebuildAccSupplementsFromAccommodation(LanguageCourseBooking $booking, array $pricing): array
    {
        if (! $booking->accommodation) {
            return [];
        }

        $card = $this->support->accommodationCard($booking->accommodation);
        $currency = strtoupper((string) ($booking->display_currency ?: ($pricing['currency'] ?? 'GBP')));
        $startDate = optional($booking->start_date)->format('Y-m-d')
            ?: (is_array($booking->selection_snapshot) ? ($booking->selection_snapshot['start_date'] ?? null) : null);
        $accAge = $booking->user_age
            ?? (is_array($booking->selection_snapshot) ? ($booking->selection_snapshot['acc_age'] ?? null) : null);

        return app(LanguageCoursePricingService::class)->getAccommodationSupplements(
            $card,
            (int) $booking->weeks,
            $startDate,
            $accAge,
            $currency,
        );
    }

    /**
     * @param  array<string, mixed>  $line
     * @return array{0: ?string, 1: ?string}
     */
    private function formatAccSupplementDetail(LanguageCourseBooking $booking, array $line): array
    {
        $key = (string) ($line['key'] ?? '');
        if (! in_array($key, ['summer', 'winter', 'other'], true)) {
            return [null, null];
        }

        $weeks = (int) ($line['weeks'] ?? 0);
        $unit = (float) ($line['unit'] ?? 0);
        $perWeek = (bool) ($line['perWeek'] ?? false);
        $start = $line['start_date'] ?? null;
        $end = $line['end_date'] ?? null;

        if ((! $start || ! $end) && $booking->accommodation) {
            $acc = $booking->accommodation;
            if ($key === 'summer') {
                $start = optional($acc->summer_start_date)->format('Y-m-d');
                $end = optional($acc->summer_end_date)->format('Y-m-d');
            } elseif ($key === 'winter') {
                $start = optional($acc->winter_start_date)->format('Y-m-d');
                $end = optional($acc->winter_end_date)->format('Y-m-d');
            } elseif ($key === 'other') {
                $start = optional($acc->other_start_date)->format('Y-m-d');
                $end = optional($acc->other_end_date)->format('Y-m-d');
            }
        }

        if ($weeks <= 0 && $unit <= 0 && ! $start && ! $end) {
            return [null, null];
        }

        $unitFmt = rtrim(rtrim(number_format($unit, 2, '.', ''), '0'), '.');
        if ($unitFmt === '') {
            $unitFmt = '0';
        }

        $period = null;
        if ($start && $end) {
            $period = $this->formatSupplementPeriod((string) $start, (string) $end);
        }

        $chunks = [];
        if ($perWeek && $unit > 0) {
            $chunks[] = "{$unitFmt}/week";
        } elseif ($unit > 0) {
            $chunks[] = $unitFmt;
        }

        $detail = implode(' ', $chunks);
        if ($period) {
            $detail = $detail !== '' ? "{$detail}-{$period}" : $period;
        }

        return [$detail !== '' ? $detail : null, $detail !== '' ? $detail : null];
    }

    private function formatSupplementPeriod(string $start, string $end): string
    {
        try {
            $startFmt = \Carbon\Carbon::parse($start)->format('j M');
            $endFmt = \Carbon\Carbon::parse($end)->format('j M');

            return "{$startFmt} - {$endFmt}";
        } catch (\Throwable) {
            return "{$start} - {$end}";
        }
    }

    /**
     * @return list<array<string, string>>
     */
    private function paymentBanks(): array
    {
        return BankAccount::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('name_en')
            ->get()
            ->map(fn (BankAccount $account) => [
                'name' => $account->name_en,
                'ar_name' => $account->name_ar,
                'logo_text' => $account->logo_text ?: $account->name_en,
                'logo_url' => $this->support->toPublicUrl($account->logo_path),
                'beneficiary' => $account->beneficiary_en,
                'ar_beneficiary' => $account->beneficiary_ar,
                'account_number' => $account->account_number,
                'iban' => $account->iban,
            ])
            ->values()
            ->all();
    }
}
