<?php

namespace App\Services\Staff;

use App\Models\LanguageCourseBooking;
use App\Models\OnlineCourseBooking;
use App\Models\Quotation;
use App\Support\InvoicePdfRenderer;
use App\Support\PdfInvoiceLocale;
use Illuminate\Http\Response;

class BookingPdfService
{
    public function __construct(
        private readonly BookingDetailService $detailService,
        private readonly InvoicePdfRenderer $pdfRenderer,
    ) {
    }

    public function schoolCopy(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        string $brand = 'pioneers',
        string $locale = 'en',
    ): Response {
        $detail = $this->detailService->payload($booking, $type, true) ?? [];
        $locale = PdfInvoiceLocale::normalize($locale);
        $filename = ($booking->reference_no ?? 'booking')."-school-{$locale}.pdf";

        return $this->downloadPdf('pdf.bookings.school-copy', $filename, $booking, $detail, 'school', $brand, $locale);
    }

    public function studentCopy(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        string $brand = 'pioneers',
        string $locale = 'en',
    ): Response {
        $detail = $this->detailService->payload($booking, $type) ?? [];
        $locale = PdfInvoiceLocale::normalize($locale);
        $filename = ($booking->reference_no ?? 'booking')."-student-{$locale}.pdf";

        return $this->downloadPdf('pdf.bookings.student-copy', $filename, $booking, $detail, 'student', $brand, $locale);
    }

    /**
     * Student-facing layout (banks/contact) with school-copy pricing (no Pioneers discounts).
     */
    public function studentNoDiscountCopy(
        LanguageCourseBooking|OnlineCourseBooking $booking,
        string $type,
        string $brand = 'pioneers',
        string $locale = 'en',
    ): Response {
        $studentDetail = $this->detailService->payload($booking, $type) ?? [];
        $schoolDetail = $this->detailService->payload($booking, $type, true) ?? [];
        $detail = array_merge($studentDetail, $schoolDetail, [
            'student_name' => $studentDetail['student_name'] ?? $schoolDetail['student_name'] ?? null,
            'payment_banks' => $studentDetail['payment_banks'] ?? [],
        ]);
        $locale = PdfInvoiceLocale::normalize($locale);
        $filename = ($booking->reference_no ?? 'booking')."-student-{$locale}.pdf";

        return $this->downloadPdf('pdf.bookings.student-copy', $filename, $booking, $detail, 'student', $brand, $locale);
    }

    public function quotationProforma(Quotation $quotation, string $brand = 'pioneers', string $locale = 'en'): Response
    {
        $quotation->load(['student', 'school']);
        $locale = PdfInvoiceLocale::normalize($locale);
        $filename = ($quotation->reference_no ?? 'quote')."-{$locale}.pdf";
        $invoice = app(BookingInvoiceViewData::class)->fromQuotation($quotation, $brand, $locale);

        return $this->pdfRenderer->download('pdf.quotations.proforma', [
            'quotation' => $quotation,
            'invoice' => $invoice,
        ], $filename, $locale);
    }

    /** @param  array<string, mixed>  $detail */
    private function downloadPdf(
        string $view,
        string $filename,
        LanguageCourseBooking|OnlineCourseBooking $booking,
        array $detail,
        string $copy,
        string $brand = 'pioneers',
        string $locale = 'en',
    ): Response {
        return $this->pdfRenderer->download($view, [
            'booking' => $booking,
            'detail' => $detail,
            'type' => $booking instanceof OnlineCourseBooking ? 'online_course' : 'language_course',
            'invoice' => app(BookingInvoiceViewData::class)->fromDetail($detail, $booking, $copy, $brand, $locale),
        ], $filename, $locale);
    }
}
