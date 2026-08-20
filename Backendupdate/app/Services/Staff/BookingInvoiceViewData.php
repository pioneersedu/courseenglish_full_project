<?php

namespace App\Services\Staff;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Quotation;
use App\Models\Setting;
use App\Support\CourseEnglishApiSupport;
use App\Support\PdfInvoiceLocale;
use App\Support\QuotationInvoicePresenter;
use Illuminate\Support\Facades\Storage;

class BookingInvoiceViewData
{
    public function __construct(
        private readonly CourseEnglishApiSupport $support,
    ) {
    }

    /**
     * @param  array<string, mixed>  $detail
     * @return array<string, mixed>
     */
    public function fromDetail(array $detail, LanguageCourseBooking|OnlineCourseBooking $booking, string $copy = 'student', string $brand = 'pioneers', string $locale = 'en'): array
    {
        $locale = PdfInvoiceLocale::normalize($locale);

        return $this->fromPayload(array_merge($detail, [
            'reference_no' => $detail['reference_no'] ?? $booking->reference_no,
            'school_name' => $detail['school_name'] ?? $booking->school?->name_en,
            'start_date' => $detail['start_date'] ?? optional($booking->start_date)->format('Y-m-d'),
            'currency' => $detail['currency'] ?? $booking->display_currency ?? 'SAR',
            'total' => $detail['final_price'] ?? $detail['total'] ?? $booking->total_amount,
        ]), $copy, array_merge($this->brandOverrides($brand), [
            'locale' => $locale,
            't' => PdfInvoiceLocale::strings($locale, $copy),
            'copy_label' => PdfInvoiceLocale::strings($locale, $copy)['copy_label'],
            'document_title' => PdfInvoiceLocale::strings($locale, $copy)['document_title'],
            'reference_label' => PdfInvoiceLocale::strings($locale, $copy)['reference_label'],
        ]));
    }

    public function fromQuotation(Quotation $quotation, string $brand = 'pioneers', string $locale = 'en'): array
    {
        $locale = PdfInvoiceLocale::normalize($locale);
        $strings = PdfInvoiceLocale::strings($locale, 'student');
        $detail = app(QuotationInvoicePresenter::class)->detail($quotation) ?? [];

        return $this->fromPayload($detail, 'student', array_merge($this->brandOverrides($brand), [
            'locale' => $locale,
            't' => $strings,
            'copy_label' => $locale === 'ar' ? 'عرض سعر مبدئي' : 'Initial Quotation',
            'reference_label' => $locale === 'ar' ? 'رقم العرض' : 'Quotation #',
            'document_title' => $strings['document_title'],
            'show_contact' => false,
        ]));
    }

    /**
     * @param  array<string, mixed>  $detail
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    public function fromPayload(array $detail, string $copy = 'student', array $overrides = []): array
    {
        $currency = strtoupper((string) ($detail['currency'] ?? 'SAR'));
        $feeLines = $detail['fee_lines'] ?? [];
        $discountLines = $detail['discount_lines'] ?? [];
        $totalDiscount = (float) ($detail['total_discount'] ?? 0);
        $total = (float) ($detail['final_price'] ?? $detail['total'] ?? 0);

        $schoolLogo = $this->resolveImagePath($detail['school_logo'] ?? $detail['logo'] ?? null);
        $courseImage = $this->resolveImagePath($detail['course_image'] ?? $detail['image'] ?? null);

        $banks = [];
        if ($copy === 'student') {
            foreach ($detail['payment_banks'] ?? [] as $bank) {
                $banks[] = [
                    'name' => $bank['name'] ?? '',
                    'beneficiary' => $bank['beneficiary'] ?? '',
                    'account_number' => $bank['account_number'] ?? '',
                    'iban' => $bank['iban'] ?? '',
                    'logo_path' => $this->resolveImagePath($bank['logo_url'] ?? null),
                    'logo_text' => $bank['logo_text'] ?? ($bank['name'] ?? ''),
                ];
            }
        }

        $payload = array_merge([
            'copy' => $copy,
            'copy_label' => $copy === 'school'
                ? ($detail['copy_label'] ?? 'School Copy')
                : 'Initial Quotation',
            'reference_no' => $detail['reference_no'] ?? '',
            'reference_label' => 'Booking #',
            'document_title' => 'View invoice',
            'school_name' => $detail['school_name'] ?? '',
            'student_name' => $detail['student_name'] ?? $detail['contact_name'] ?? '',
            'course_name' => $detail['course_name'] ?? null,
            'start_date' => $detail['start_date'] ?? null,
            'valid_until' => $detail['valid_until'] ?? null,
            'currency' => $currency,
            'total' => $total,
            'total_discount' => $totalDiscount,
            'fee_lines' => $feeLines,
            'discount_lines' => $discountLines,
            'banks' => $banks,
            'school_logo_path' => $schoolLogo ?: $courseImage,
            'brand_label' => 'Pioneers Edu',
            'brand_logo_path' => null,
            'show_payment' => $copy === 'student' && count($banks) > 0,
            'show_contact' => $copy === 'student',
        ], $overrides);

        $locale = PdfInvoiceLocale::normalize($payload['locale'] ?? 'en');
        $payload['locale'] = $locale;
        $payload['currency_display'] = PdfInvoiceLocale::currencyLabel($currency, $locale);
        $payload['student_name'] = $detail['student_name'] ?? $detail['contact_name'] ?? $payload['student_name'] ?? '';
        $payload['header_title_parts'] = self::headerTitleParts($detail, $locale);
        $payload['header_title'] = implode(' - ', $payload['header_title_parts']);
        $payload['header_subtitle'] = self::headerSubtitle($detail, $locale);

        if ($locale === 'ar') {
            $payload['fee_lines'] = PdfInvoiceLocale::localizeLines($payload['fee_lines'] ?? []);
            $payload['discount_lines'] = PdfInvoiceLocale::localizeLines($payload['discount_lines'] ?? []);
        }

        $payload['fee_lines'] = array_map(function (array $line) use ($locale): array {
            $detailText = trim((string) ($line['detail'] ?? ''));
            if ($detailText === '' && ($line['key'] ?? '') === 'course') {
                $line['detail'] = $locale === 'ar'
                    ? '20 درس/أسبوع - 15 ساعة/أسبوع'
                    : '20 lessons/week-15 hours/week';
            }

            return $line;
        }, $payload['fee_lines'] ?? []);

        if (($payload['copy'] ?? 'student') !== 'school') {
            $payload = self::inlineFeeWaivers($payload);
        }

        return $payload;
    }

    /**
     * Merge free material / pickup / accommodation waiver discounts into the fee row
     * (strikethrough amount + "Free with discount"), matching the on-screen invoice.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private static function inlineFeeWaivers(array $payload): array
    {
        $inlineTypes = ['pickup', 'material_books', 'accommodation'];
        $discountLines = $payload['discount_lines'] ?? [];
        $visibleDiscounts = [];
        $waivedTypes = [];

        foreach ($discountLines as $line) {
            if (! empty($line['is_summary'])) {
                continue;
            }

            $freeFor = self::resolveDiscountWaiverType($line);
            if ($freeFor && in_array($freeFor, $inlineTypes, true)) {
                $waivedTypes[$freeFor] = $line;
                continue;
            }

            $visibleDiscounts[] = $line;
        }

        $payload['fee_lines'] = array_map(function (array $line) use ($waivedTypes, $payload): array {
            $type = self::resolveFeeWaiverType($line);
            if (! $type || ! isset($waivedTypes[$type])) {
                return $line;
            }

            $waiver = $waivedTypes[$type];
            $amount = (float) ($line['amount'] ?? 0);
            if ($amount <= 0) {
                $amount = abs((float) ($waiver['amount'] ?? 0));
            }

            $line['amount'] = $amount;
            $line['waived'] = true;
            $line['free_with_discount'] = true;
            $line['original_amount'] = $amount;
            $note = ($payload['t']['free_with_discount'] ?? null)
                ?: (($payload['locale'] ?? 'en') === 'ar' ? 'مجاني مع الخصم' : 'Free with discount');
            $line['free_with_discount_label'] = $note;
            // Keep the base label clean; blade/HTML renders the green note separately.
            $label = (string) ($line['label'] ?? '');
            if ($label !== '' && str_contains($label, '('.$note.')')) {
                $line['label'] = trim(str_replace('('.$note.')', '', $label));
            }

            return $line;
        }, $payload['fee_lines'] ?? []);

        // Keep non-summary discounts; rebuild optional summary from remaining lines.
        $payload['discount_lines'] = array_values(array_filter(
            $visibleDiscounts,
            fn (array $line) => empty($line['is_summary']),
        ));

        return $payload;
    }

    /** @param  array<string, mixed>  $line */
    private static function resolveFeeWaiverType(array $line): ?string
    {
        $key = (string) ($line['key'] ?? '');
        if (in_array($key, ['pickup', 'material_books', 'accommodation'], true)) {
            return $key;
        }

        if (! empty($line['waived']) && ($key === 'mandatory_weekly' || preg_match('/material|books|مواد|كتب/ui', (string) ($line['label'] ?? '')))) {
            return 'material_books';
        }

        if (preg_match('/material|books|مواد|كتب/ui', (string) ($line['label'] ?? ''))) {
            return 'material_books';
        }

        return null;
    }

    /** @param  array<string, mixed>  $line */
    private static function resolveDiscountWaiverType(array $line): ?string
    {
        $freeFor = (string) ($line['freeFor'] ?? '');
        if (in_array($freeFor, ['pickup', 'material_books', 'accommodation'], true)) {
            return $freeFor;
        }

        // Only pioneers waiver rows — never school promos like accommodation_discount.
        $key = strtolower((string) ($line['key'] ?? ''));
        if (! str_starts_with($key, 'pioneers_waiver')) {
            return null;
        }

        if (str_contains($key, 'pickup')) {
            return 'pickup';
        }
        if (str_contains($key, 'material')) {
            return 'material_books';
        }
        if (str_contains($key, 'accommodation')) {
            return 'accommodation';
        }

        return null;
    }

    /**
     * @return array{brand_label: string, brand_logo_path: ?string}
     */
    private function brandOverrides(string $brand): array
    {
        if ($brand === 'course_english') {
            $fallbackLogo = resource_path('pdf/courseenglish-logo.png');

            return [
                'brand_label' => 'Course English',
                'brand_logo_path' => $this->resolveStoredSettingLogo('course_english_logo')
                    ?? (is_file($fallbackLogo) ? $fallbackLogo : null),
            ];
        }

        return [
            'brand_label' => (string) (Setting::get('site_name') ?: 'Pioneers Edu'),
            'brand_logo_path' => $this->resolveStoredSettingLogo('logo'),
        ];
    }

    private function resolveStoredSettingLogo(string $key): ?string
    {
        $storedPath = Setting::get($key);

        if (! is_string($storedPath) || $storedPath === '') {
            return null;
        }

        return $this->resolveImagePath($storedPath);
    }

    /**
     * Arabic visual order: school AR - city AR - school EN.
     * Each part is isolated in the PDF so bidi does not reverse the Arabic pair.
     *
     * @param  array<string, mixed>  $detail
     * @return list<string>
     */
    public static function headerTitleParts(array $detail, string $locale): array
    {
        $schoolEn = trim((string) ($detail['school_name'] ?? ''));
        $schoolAr = trim((string) ($detail['school_ar_name'] ?? ''));
        $cityEn = trim((string) ($detail['city_name'] ?? ''));
        $cityAr = trim((string) ($detail['city_ar_name'] ?? ''));

        if ($locale === 'ar') {
            $school = $schoolAr !== '' ? $schoolAr : $schoolEn;
            $city = $cityAr !== '' ? $cityAr : $cityEn;
            $parts = [];
            if ($school !== '') {
                $parts[] = $school;
            }
            if ($city !== '') {
                $parts[] = $city;
            }
            if ($schoolEn !== '' && $schoolEn !== $school) {
                $parts[] = $schoolEn;
            }

            return $parts;
        }

        return array_values(array_filter([
            $schoolEn !== '' ? $schoolEn : $schoolAr,
            $cityEn !== '' ? $cityEn : $cityAr,
        ], fn ($part) => $part !== ''));
    }

    /**
     * @param  array<string, mixed>  $detail
     */
    private static function headerSubtitle(array $detail, string $locale): string
    {
        $city = $locale === 'ar'
            ? trim((string) ($detail['city_ar_name'] ?? $detail['city_name'] ?? ''))
            : trim((string) ($detail['city_name'] ?? $detail['city_ar_name'] ?? ''));
        $country = $locale === 'ar'
            ? trim((string) ($detail['country_ar_name'] ?? $detail['country_name'] ?? ''))
            : trim((string) ($detail['country_name'] ?? $detail['country_ar_name'] ?? ''));

        return implode(' - ', array_values(array_filter([$city, $country], fn ($part) => $part !== '')));
    }

    private function resolveImagePath(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $path = $url;
        if (str_contains($path, '/storage/')) {
            $path = substr($path, strpos($path, '/storage/') + strlen('/storage/'));
        }

        $path = ltrim(str_replace('\\', '/', $path), '/');
        if ($path && Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->path($path);
        }

        if (is_file(public_path($url))) {
            return public_path($url);
        }

        return null;
    }
}
