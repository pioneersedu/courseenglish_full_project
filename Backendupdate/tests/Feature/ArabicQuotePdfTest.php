<?php

namespace Tests\Feature;

use App\Support\InvoicePdfRenderer;
use App\Support\PdfBrandFont;
use App\Support\PdfInvoiceLocale;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArabicQuotePdfTest extends TestCase
{
    use RefreshDatabase;

    public function test_graphik_arabic_font_files_are_present(): void
    {
        $this->assertTrue(PdfBrandFont::isAvailable(), 'Graphik Arabic TTF files must exist for PDF output.');
        $this->assertStringContainsString('Graphik Arabic', PdfBrandFont::cssFontFaces());
    }

    public function test_english_student_copy_pdf_succeeds(): void
    {
        $response = app(InvoicePdfRenderer::class)->download(
            'pdf.bookings.student-copy',
            ['invoice' => $this->invoice('en')],
            'quote-en.pdf',
            'en'
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringStartsWith('%PDF', $response->getContent());
        $this->assertGreaterThan(2000, strlen($response->getContent()));
        $this->assertLessThan(8, $this->pdfPageCount($response->getContent()));
    }

    public function test_arabic_quotation_html_renders_to_pdf(): void
    {
        $html = view('pdf.quotations.proforma', [
            'invoice' => $this->invoice('ar', withBanks: false),
        ])->render();

        $this->assertStringContainsString('عرض سعر مبدئي', $html);
        $this->assertStringContainsString('اسم الطالب', $html);
        $this->assertStringContainsString('20 درس/أسبوع - 15 ساعة/أسبوع', $html);
        $this->assertStringContainsString('#40a6e6', $html);
        $this->assertStringNotContainsString('نسخة الطالب', $html);
        $this->assertStringNotContainsString('#e64040', $html);
        $this->assertStringContainsString('dir="ltr"', $html);
        $this->assertStringContainsString('align="right"', $html);

        $response = app(InvoicePdfRenderer::class)->downloadMpdf($html, 'quote-ar.pdf');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('application/pdf', $response->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF', $response->getContent());
        $this->assertGreaterThan(2000, strlen($response->getContent()));
        $this->assertLessThan(4, $this->pdfPageCount($response->getContent()));
    }

    public function test_arabic_student_copy_with_banks_does_not_blank_or_crash(): void
    {
        $response = app(InvoicePdfRenderer::class)->download(
            'pdf.bookings.student-copy',
            ['invoice' => $this->invoice('ar', withBanks: true)],
            'quote-ar-banks.pdf',
            'ar'
        );

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringStartsWith('%PDF', $response->getContent());
        $this->assertLessThan(3, $this->pdfPageCount($response->getContent()));
        $this->assertStringContainsString('£ 1,200.00', view('pdf.bookings.student-copy', ['invoice' => $this->invoice('ar', withBanks: true)])->render());
        $this->assertStringContainsString('Initial Quotation', view('pdf.bookings.student-copy', ['invoice' => $this->invoice('en')])->render());
        $this->assertStringContainsString('Student Name', view('pdf.bookings.student-copy', ['invoice' => $this->invoice('en')])->render());
        $this->assertStringContainsString('20 lessons/week-15 hours/week', view('pdf.bookings.student-copy', ['invoice' => $this->invoice('en')])->render());
    }

    public function test_arabic_header_title_is_school_city_then_english(): void
    {
        $parts = \App\Services\Staff\BookingInvoiceViewData::headerTitleParts([
            'school_name' => 'CES - Centre of English Studies',
            'school_ar_name' => 'معهد سي إي إس',
            'city_name' => 'London',
            'city_ar_name' => 'لندن',
        ], 'ar');

        $this->assertSame(['معهد سي إي إس', 'لندن', 'CES - Centre of English Studies'], $parts);

        $html = view('pdf.quotations.proforma', [
            'invoice' => array_merge($this->invoice('ar'), [
                'header_title_parts' => $parts,
            ]),
        ])->render();

        $schoolPos = strpos($html, 'معهد سي إي إس');
        $cityPos = strpos($html, 'لندن');
        $englishPos = strpos($html, 'CES - Centre of English Studies');
        $this->assertNotFalse($schoolPos);
        $this->assertNotFalse($cityPos);
        $this->assertNotFalse($englishPos);
        $this->assertTrue($schoolPos < $cityPos && $cityPos < $englishPos);
        $this->assertStringContainsString('dir="rtl"', $html);
        $this->assertStringContainsString('graphikarabic', $html);
        $this->assertStringContainsString('dejavusans', $html);
        $this->assertStringNotContainsString('Studies English of Centre', $html);
    }

    public function test_transparent_png_logo_flattens_to_white_jpeg(): void
    {
        $png = sys_get_temp_dir().'/pdf-logo-alpha.png';
        $im = imagecreatetruecolor(20, 20);
        imagealphablending($im, false);
        imagesavealpha($im, true);
        $clear = imagecolorallocatealpha($im, 0, 0, 0, 127);
        imagefilledrectangle($im, 0, 0, 19, 19, $clear);
        imagepng($im, $png);
        imagedestroy($im);

        $jpeg = \App\Support\PdfInvoiceImage::rasterizeToWhiteJpeg($png);
        $this->assertNotNull($jpeg);
        $decoded = imagecreatefromstring($jpeg);
        $this->assertNotFalse($decoded);
        $rgb = imagecolorat($decoded, 10, 10);
        $r = ($rgb >> 16) & 0xFF;
        $g = ($rgb >> 8) & 0xFF;
        $b = $rgb & 0xFF;
        imagedestroy($decoded);
        @unlink($png);

        $this->assertGreaterThan(240, $r);
        $this->assertGreaterThan(240, $g);
        $this->assertGreaterThan(240, $b);
    }

    public function test_gbp_symbol_sits_before_the_amount(): void
    {
        $this->assertSame('£ 6,770.00', PdfInvoiceLocale::formatAmount(6770, 'GBP'));
        $this->assertSame('- £ 10.00', PdfInvoiceLocale::formatAmount(-10, '£'));
        $this->assertSame('£ 10.00-', PdfInvoiceLocale::formatAmount(-10, '£', 'ar'));
        $this->assertSame('1,200.00 ر.س', PdfInvoiceLocale::formatAmount(1200, 'ر.س'));
    }

    /** @return array<string, mixed> */
    private function invoice(string $locale, bool $withBanks = false): array
    {
        $invoice = [
            'locale' => $locale,
            'copy' => 'student',
            'copy_label' => $locale === 'ar' ? 'عرض سعر مبدئي' : 'Initial Quotation',
            'header_title' => $locale === 'ar' ? 'معهد لندن - لندن - CES London' : 'CES London - London',
            'header_subtitle' => $locale === 'ar' ? 'لندن - المملكة المتحدة' : 'London - United Kingdom',
            'student_name' => 'tanvir tanim',
            'reference_no' => $locale === 'ar' ? 'Q-AR-1' : 'Q-EN-1',
            'school_name' => $locale === 'ar' ? 'معهد لندن' : 'CES London',
            'fee_lines' => [
                [
                    'key' => 'course',
                    'label' => $locale === 'ar' ? 'دورة لغة إنجليزية عامة' : 'General English',
                    'amount' => 1200,
                    'detail' => $locale === 'ar' ? '20 درس/أسبوع - 15 ساعة/أسبوع' : '20 lessons/week-15 hours/week',
                ],
            ],
            'discount_lines' => [],
            't' => PdfInvoiceLocale::strings($locale),
            'currency_display' => $locale === 'ar' ? '£' : 'GBP',
            'currency' => 'GBP',
            'total' => 1200,
            'start_date' => '2026-09-07',
            'show_contact' => true,
            'show_payment' => $withBanks,
        ];

        if ($withBanks) {
            $invoice['banks'] = [
                ['name' => 'Riyad', 'beneficiary' => 'Course English', 'account_number' => '123', 'iban' => 'SA00', 'logo_text' => 'Riyad'],
                ['name' => 'Alinma', 'beneficiary' => 'Course English', 'account_number' => '456', 'iban' => 'SA01', 'logo_text' => 'Alinma'],
                ['name' => 'SNB', 'beneficiary' => 'Course English', 'account_number' => '789', 'iban' => 'SA02', 'logo_text' => 'SNB'],
            ];
        }

        return $invoice;
    }

    private function pdfPageCount(string $pdf): int
    {
        if (preg_match('/\/Count\s+(\d+)/', $pdf, $match)) {
            return (int) $match[1];
        }

        return substr_count($pdf, '/Type /Page');
    }
}
