<?php

namespace App\Support;

final class PdfInvoiceImage
{
    private const PAD_PX = 8;

    /** @return array{html: string, width: int, height: int}|null */
    public static function fit(?string $path, int $maxWidth, int $maxHeight, string $alt = ''): ?array
    {
        $jpeg = self::rasterizeToWhiteJpeg($path);
        if ($jpeg === null) {
            return null;
        }

        $info = @getimagesizefromstring($jpeg);
        if (! is_array($info) || ($info[0] ?? 0) < 1 || ($info[1] ?? 0) < 1) {
            return null;
        }

        $naturalWidth = (int) $info[0];
        $naturalHeight = (int) $info[1];
        $scale = min($maxWidth / $naturalWidth, $maxHeight / $naturalHeight, 2.0);
        $width = max(1, (int) round($naturalWidth * $scale));
        $height = max(1, (int) round($naturalHeight * $scale));
        $widthMm = round($width * 25.4 / 96, 2);
        $heightMm = round($height * 25.4 / 96, 2);
        $safeAlt = htmlspecialchars($alt, ENT_QUOTES, 'UTF-8');
        $dataUri = 'data:image/jpeg;base64,'.base64_encode($jpeg);

        return [
            'width' => $width,
            'height' => $height,
            'html' => '<img src="'.$dataUri.'" alt="'.$safeAlt.'" width="'.$width.'" height="'.$height.'" style="width:'.$widthMm.'mm;height:'.$heightMm.'mm;border:0;margin:0;padding:0;background:#ffffff;" />',
        ];
    }

    public static function tag(?string $path, int $maxWidth, int $maxHeight, string $alt = ''): string
    {
        return self::fit($path, $maxWidth, $maxHeight, $alt)['html'] ?? '';
    }

    /**
     * Flatten any logo onto white JPEG bytes so mPDF cannot paint PNG alpha as black
     * or clip the left edge of the Course English mark in RTL.
     */
    public static function rasterizeToWhiteJpeg(?string $path): ?string
    {
        if (! $path || ! is_file($path) || ! function_exists('imagecreatetruecolor')) {
            return null;
        }

        $info = @getimagesize($path);
        if (! is_array($info) || ($info[0] ?? 0) < 1 || ($info[1] ?? 0) < 1) {
            return null;
        }

        $source = self::loadGdImage($path, (int) $info[2]);
        if ($source === false) {
            return null;
        }

        $srcW = imagesx($source);
        $srcH = imagesy($source);
        $pad = self::PAD_PX;
        $dstW = $srcW + ($pad * 2);
        $dstH = $srcH + ($pad * 2);

        $canvas = imagecreatetruecolor($dstW, $dstH);
        if ($canvas === false) {
            imagedestroy($source);

            return null;
        }

        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefilledrectangle($canvas, 0, 0, $dstW, $dstH, $white);
        imagealphablending($canvas, true);
        imagealphablending($source, true);
        imagesavealpha($source, true);
        imagecopy($canvas, $source, $pad, $pad, 0, 0, $srcW, $srcH);
        imagedestroy($source);

        ob_start();
        imagejpeg($canvas, null, 92);
        $bytes = (string) ob_get_clean();
        imagedestroy($canvas);

        return $bytes !== '' ? $bytes : null;
    }

    /** @return \GdImage|resource|false */
    private static function loadGdImage(string $path, int $type)
    {
        return match ($type) {
            IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            IMAGETYPE_PNG => @imagecreatefrompng($path),
            IMAGETYPE_GIF => @imagecreatefromgif($path),
            IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
            default => false,
        };
    }
}
