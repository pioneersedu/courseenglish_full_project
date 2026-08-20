<?php

namespace App\Support;

use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\File;
use Mpdf\Mpdf;
use RuntimeException;

final class InvoicePdfRenderer
{
    public function download(string $view, array $data, string $filename, string $locale): Response
    {
        $html = view($view, $data)->render();
        $locale = PdfInvoiceLocale::normalize($locale);

        if ($locale === 'ar' && class_exists(Mpdf::class)) {
            return $this->downloadMpdf($html, $filename);
        }

        return $this->configureDomPdf(Pdf::loadHTML($html))->download($filename);
    }

    public function downloadMpdf(string $html, string $filename): Response
    {
        $tempDir = storage_path('app/mpdf');
        File::ensureDirectoryExists($tempDir);

        $mpdf = new Mpdf(array_merge([
            'mode' => 'utf-8',
            'format' => 'A4',
            'tempDir' => $tempDir,
            'margin_left' => 12,
            'margin_right' => 12,
            'margin_top' => 12,
            'margin_bottom' => 12,
        ], PdfBrandFont::mpdfOptions()));

        $mpdf->autoScriptToLang = true;
        $mpdf->autoLangToFont = true;
        $mpdf->useSubstitutions = true;
        $mpdf->simpleTables = false;
        $mpdf->packTableData = false;
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->dpi = 96;
        $mpdf->img_dpi = 96;
        $mpdf->showImageErrors = false;
        $mpdf->SetDirectionality('rtl');

        try {
            $mpdf->WriteHTML($this->htmlForMpdf($html));
        } catch (\Throwable $e) {
            throw new RuntimeException('Arabic PDF generation failed: '.$e->getMessage(), 0, $e);
        }

        return response($mpdf->Output('', 'S'), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    private function htmlForMpdf(string $html): string
    {
        $html = preg_replace('/@font-face\s*\{[^{}]*\}/i', '', $html) ?? $html;
        $html = preg_replace('/@page\s*\{[^{}]*\}/i', '', $html) ?? $html;
        $html = str_replace(
            ["'Graphik Arabic', graphikarabic, sans-serif", "'Graphik Arabic'", 'Graphik Arabic'],
            'graphikarabic',
            $html
        );
        $html = str_replace('page-break-inside: avoid', 'page-break-inside: auto', $html);
        $html = str_replace('overflow: hidden', 'overflow: visible', $html);

        return $html;
    }

    private function configureDomPdf(\Barryvdh\DomPDF\PDF $pdf): \Barryvdh\DomPDF\PDF
    {
        File::ensureDirectoryExists(storage_path('fonts'));

        return $pdf
            ->setPaper('a4', 'portrait')
            ->setOption('isRemoteEnabled', true)
            ->setOption('defaultMediaType', 'print')
            ->setOption('isHtml5ParserEnabled', true)
            ->setOption('isFontSubsettingEnabled', true)
            ->setOption('fontCache', storage_path('fonts'));
    }
}
