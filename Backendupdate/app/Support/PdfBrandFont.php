<?php

namespace App\Support;

use Mpdf\Config\ConfigVariables;
use Mpdf\Config\FontVariables;

final class PdfBrandFont
{
    public const FAMILY = 'graphikarabic';

    public const CSS_FAMILY = "'Graphik Arabic', graphikarabic, sans-serif";

    public static function directory(): string
    {
        return resource_path('fonts/graphik-arabic');
    }

    public static function isAvailable(): bool
    {
        return is_file(self::directory().'/GraphikArabic-Regular.ttf')
            && is_file(self::directory().'/GraphikArabic-Bold.ttf');
    }

    /** @return array<string, mixed> */
    public static function mpdfOptions(): array
    {
        $defaults = (new ConfigVariables())->getDefaults();
        $fontData = (new FontVariables())->getDefaults()['fontdata'];

        if (! self::isAvailable()) {
            return [
                'fontDir' => $defaults['fontDir'],
                'fontdata' => $fontData,
                'default_font' => 'dejavusans',
            ];
        }

        return [
            'fontDir' => array_merge($defaults['fontDir'], [self::directory()]),
            'fontdata' => $fontData + [
                self::FAMILY => [
                    'R' => 'GraphikArabic-Regular.ttf',
                    'B' => 'GraphikArabic-Bold.ttf',
                    'useOTL' => 0xFF,
                    'useKashida' => 75,
                ],
            ],
            'default_font' => self::FAMILY,
            'default_font_size' => 12,
        ];
    }

    public static function cssFontFaces(): string
    {
        if (! self::isAvailable()) {
            return '';
        }

        $faces = [
            400 => 'GraphikArabic-Regular.ttf',
            500 => 'GraphikArabic-Medium.ttf',
            600 => 'GraphikArabic-Semibold.ttf',
            700 => 'GraphikArabic-Bold.ttf',
        ];

        $css = '';
        foreach ($faces as $weight => $file) {
            $path = self::directory().'/'.$file;
            if (! is_file($path)) {
                continue;
            }
            $url = 'file://'.str_replace('\\', '/', $path);
            $css .= "@font-face { font-family: 'Graphik Arabic'; src: url('{$url}') format('truetype'); font-weight: {$weight}; font-style: normal; }\n";
        }

        return $css;
    }
}
