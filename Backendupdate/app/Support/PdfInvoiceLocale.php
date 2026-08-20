<?php

namespace App\Support;

final class PdfInvoiceLocale
{
    /** @var array<string, string> */
    private const FEE_LABELS = [
        'registration' => 'رسوم التسجيل',
        'material_books' => 'رسوم المواد والكتب',
        'mandatory' => 'رسوم إضافية إلزامية',
        'pickup' => 'الاستقبال من المطار',
        'insurance' => 'التأمين',
        'Registration Fee' => 'رسوم التسجيل',
        'Material / Books Fee' => 'رسوم المواد والكتب',
        'Mandatory Fee' => 'رسوم إضافية إلزامية',
        'Airport Pickup' => 'الاستقبال من المطار',
        'Homestay Accommodation' => 'إقامة مع عائلة',
        'General English Course' => 'دورة لغة إنجليزية عامة',
        'English Course Discount' => 'خصم الدورة',
        'Referral Discount' => 'خصم الإحالة',
        'Total Discount' => 'إجمالي الخصم',
        'Pioneers Discount' => 'خصم Pioneers',
        'Discount' => 'خصم',
        'Free E-visa' => 'تأشيرة إلكترونية مجانية',
        'SIM Card' => 'شريحة SIM',
        'Bus / Airport Transfer' => 'نقل الحافلة / المطار',
        'Bus Transfer' => 'نقل بالحافلة',
        'E-visa' => 'التأشيرة الإلكترونية',
    ];

    /** @var array<string, string> */
    private const CURRENCY_LABELS = [
        'SAR' => 'ر.س',
        'GBP' => '£',
        'USD' => '$',
        'EUR' => '€',
        'CAD' => 'CAD',
        'AUD' => 'AUD',
        'MYR' => 'MYR',
    ];

    public static function normalize(?string $locale): string
    {
        return strtolower((string) $locale) === 'ar' ? 'ar' : 'en';
    }

    /** @return array<string, string> */
    public static function strings(string $locale, string $copy = 'student'): array
    {
        $locale = self::normalize($locale);

        if ($locale === 'ar') {
            return [
                'document_title' => 'عرض الفاتورة',
                'copy_label' => $copy === 'school' ? 'نسخة المدرسة' : 'عرض سعر مبدئي',
                'reference_label' => 'رقم الحجز',
                'student_name_label' => 'اسم الطالب',
                'total_label' => 'المبلغ الإجمالي',
                'start_date_label' => 'تاريخ البدء',
                'summary_heading' => 'ملخص الحجز',
                'column_total' => 'المبلغ الإجمالي',
                'column_index' => '#',
                'total_includes_fees' => 'الاجمالي ( السعر شامل جميع الرسوم )',
                'total_discount' => 'اجمالي الخصم',
                'contact_us' => 'تواصل معنا',
                'contact_hint' => 'إذا كنت بحاجة إلى مساعدة، يمكنك التواصل معنا عبر التفاصيل التالية',
                'email' => 'البريد الإلكتروني',
                'whatsapp' => 'واتساب',
                'quotation_notice' => 'عرض تسعيره مبدأية للحجز والتاكيد.',
                'free_with_discount' => 'مجاني مع الخصم',
                'payment_methods' => 'طرق الدفع',
                'payment_hint' => 'يمكنك الدفع عن طريق الحوالة البنكية إلى أي من البنوك التالية',
                'beneficiary' => 'اسم المستفيد',
                'account' => 'رقم الحساب',
                'iban' => 'آيبان',
                'school_note' => 'للاستخدام من قبل المدرسة الشريكة فقط. نسخة التسعير الداخلية — لا تشمل عمولات أو إحالات أو خصومات Pioneers.',
            ];
        }

        return [
            'document_title' => 'View invoice',
            'copy_label' => $copy === 'school' ? 'School Copy' : 'Initial Quotation',
            'reference_label' => 'Booking #',
            'student_name_label' => 'Student Name',
            'total_label' => 'Total',
            'start_date_label' => 'Start Date',
            'summary_heading' => 'Booking Summary',
            'column_total' => 'Total',
            'column_index' => '#',
            'total_includes_fees' => 'Total (includes all fees)',
            'total_discount' => 'Total Discount',
            'contact_us' => 'Contact Us',
            'contact_hint' => 'If you need help, you can contact us using the details below',
            'email' => 'Email',
            'whatsapp' => 'WhatsApp',
            'quotation_notice' => 'This is an initial quotation.',
            'free_with_discount' => 'Free with discount',
            'payment_methods' => 'Payment Methods',
            'payment_hint' => 'You can pay via bank transfer to any of the following banks',
            'beneficiary' => 'Beneficiary',
            'account' => 'Account',
            'iban' => 'IBAN',
            'school_note' => 'For partner school use only. Internal pricing copy — commissions, referrals, and Pioneers discounts are excluded.',
        ];
    }

    public static function currencyLabel(string $currency, string $locale = 'en'): string
    {
        $code = strtoupper(trim($currency));

        if (self::normalize($locale) === 'ar') {
            return self::CURRENCY_LABELS[$code] ?? $code;
        }

        return self::CURRENCY_LABELS[$code] ?? $code;
    }

    public static function formatAmount(float $amount, string $currencyOrSymbol, string $locale = 'en'): string
    {
        $formatted = number_format(abs($amount), 2);
        $token = trim($currencyOrSymbol);
        $code = strtoupper($token);
        $prefixSymbols = ['£', '$', '€'];
        $prefixCodes = ['GBP', 'USD', 'EUR'];

        if (in_array($token, $prefixSymbols, true)) {
            $symbol = $token;
            $prefix = true;
        } elseif (isset(self::CURRENCY_LABELS[$code])) {
            $symbol = self::CURRENCY_LABELS[$code];
            $prefix = in_array($code, $prefixCodes, true);
        } else {
            $symbol = $token !== '' ? $token : $code;
            $prefix = in_array($code, $prefixCodes, true) || in_array($symbol, $prefixSymbols, true);
        }

        $text = $prefix ? $symbol.' '.$formatted : $formatted.' '.$symbol;

        if ($amount < 0) {
            $text = self::normalize($locale) === 'ar' ? $text.'-' : '- '.$text;
        }

        return $text;
    }

    /**
     * @param  list<array<string, mixed>>  $lines
     * @return list<array<string, mixed>>
     */
    public static function localizeLines(array $lines): array
    {
        return array_map(function (array $line): array {
            $localized = $line;
            $localized['label'] = self::lineLabel($line);
            $localized['detail'] = self::lineDetail($line);

            return $localized;
        }, $lines);
    }

    /** @param array<string, mixed> $line */
    public static function lineLabel(array $line): string
    {
        $arLabel = trim((string) ($line['ar_label'] ?? ''));
        if ($arLabel !== '' && ! self::looksEnglishOnly($arLabel)) {
            return $arLabel;
        }

        $key = (string) ($line['key'] ?? '');
        if ($key !== '' && isset(self::FEE_LABELS[$key])) {
            return self::FEE_LABELS[$key];
        }

        $label = trim((string) ($line['label'] ?? ''));
        if ($label !== '' && isset(self::FEE_LABELS[$label])) {
            return self::FEE_LABELS[$label];
        }

        return $arLabel !== '' ? $arLabel : $label;
    }

    /** @param array<string, mixed> $line */
    private static function lineDetail(array $line): ?string
    {
        $arDetail = trim((string) ($line['ar_detail'] ?? ''));
        if ($arDetail !== '') {
            return $arDetail;
        }

        $detail = trim((string) ($line['detail'] ?? ''));
        if ($detail !== '') {
            if (preg_match('/^(\d+)\s+weeks?$/i', $detail, $matches)) {
                $weeks = (int) $matches[1];

                return $weeks === 1 ? 'أسبوع واحد' : "{$weeks} أسابيع";
            }

            if (preg_match('/(\d+)\s*lessons\/week\s*-\s*(\d+(?:\.\d+)?)\s*hours\/week/i', $detail, $matches)) {
                return $matches[1].' درس/أسبوع - '.$matches[2].' ساعة/أسبوع';
            }

            return $detail;
        }

        if (($line['key'] ?? '') === 'course') {
            return '20 درس/أسبوع - 15 ساعة/أسبوع';
        }

        return null;
    }

    private static function looksEnglishOnly(string $text): bool
    {
        return ! preg_match('/\p{Arabic}/u', $text);
    }
}
