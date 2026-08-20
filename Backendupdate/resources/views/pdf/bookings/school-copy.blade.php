<!DOCTYPE html>
<html lang="{{ $invoice['locale'] ?? 'en' }}" dir="{{ ($invoice['locale'] ?? 'en') === 'ar' ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <title>School Copy {{ $invoice['reference_no'] ?? '' }}</title>
    @include('pdf.bookings._invoice-styles', ['locale' => $invoice['locale'] ?? 'en'])
</head>
<body>
<div class="pdf-page">
    @include('pdf.bookings._invoice-body', ['invoice' => $invoice])
</div>
</body>
</html>
