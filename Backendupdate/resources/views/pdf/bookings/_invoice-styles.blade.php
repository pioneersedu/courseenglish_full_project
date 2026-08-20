@php($isRtl = ($locale ?? 'en') === 'ar')
<style>
@if(! $isRtl)
    {!! \App\Support\PdfBrandFont::cssFontFaces() !!}
    @page { size: A4; margin: 0; }
@endif
    * { box-sizing: border-box; }
    html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #102233;
        font-size: 12px;
        font-family: {!! $isRtl ? 'graphikarabic, dejavusans' : \App\Support\PdfBrandFont::CSS_FAMILY !!};
    }
    p, h1, h2, h3 { margin: 0; }
@if($isRtl)
    html, body { direction: rtl; text-align: right; }
    .ar-text { font-family: graphikarabic, dejavusans; }
    .en-text { font-family: dejavusans, graphikarabic; }
@endif
    .pdf-page { padding: {{ $isRtl ? '0' : '14mm 16mm' }}; }
    .ltr { direction: ltr; unicode-bidi: embed; font-family: dejavusans, graphikarabic; }
    .amount { direction: ltr; unicode-bidi: isolate; font-family: dejavusans, DejaVu Sans, sans-serif; }
    .header-table { width: 100%; margin-bottom: 8px; border-collapse: collapse; }
    .header-table td { vertical-align: top; padding: 0; }
    .logos-table { border-collapse: collapse; }
    .logos-table td { padding: 0; vertical-align: bottom; }
    .logo-gap { width: 12px; }
    .header-names { margin-top: 0; padding-top: 0; }
    .copy-label { font-size: 18px; font-weight: bold; margin: 0; color: #102233; }
    .title { font-size: 16px; font-weight: bold; margin: 0 0 4px; color: #102233; }
    .sub { color: #64748b; font-size: 12px; margin: 0; }
    .header-brand { text-align: {{ $isRtl ? 'right' : 'left' }}; }
    .header-copy { text-align: {{ $isRtl ? 'left' : 'right' }}; }
    .cards-wrap { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 16px 0 18px; }
    .info-card { width: 100%; border-collapse: collapse; border: 1px solid #40a6e6; border-radius: 10px; }
    .info-card td { padding: 12px 10px; text-align: center; vertical-align: middle; }
    .card-label { color: #40a6e6; font-weight: bold; font-size: 12px; margin: 0 0 6px; }
    .card-value { margin: 0; font-weight: bold; font-size: 15px; color: #102233; }
    table.fees { width: 100%; border-collapse: collapse; margin-top: 4px; table-layout: fixed; }
    table.fees th { background: #40a6e6; color: #fff; padding: 9px 10px; font-size: 12px; text-align: {{ $isRtl ? 'right' : 'left' }}; }
    table.fees th.col-index { text-align: center; width: 8%; }
    table.fees th.col-desc { width: 62%; }
    table.fees th.col-total { text-align: {{ $isRtl ? 'left' : 'right' }}; width: 30%; }
    table.fees td { padding: 8px 10px; font-size: 12px; border-bottom: 1px solid #e5e7eb; vertical-align: top; background: #fff; }
    table.fees td.col-index { text-align: center; }
    tr.discount-row td { color: #16a34a; }
    tr.invoice-total td { font-weight: bold; color: #40a6e6; border-top: 2px solid #40a6e6; border-bottom: 0; background: #fff !important; }
    tr.invoice-total td.col-total { text-align: {{ $isRtl ? 'left' : 'right' }}; }
    .invoice-quotation-note { text-align: center; margin: 14px 0 8px; color: #64748b; font-size: 14px; font-weight: bold; }
    .contact-section { margin-top: 10px; padding-top: 4px; }
    .contact-table { width: 100%; border-collapse: separate; border-spacing: 8px 0; }
    .contact-row { padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; font-size: 12px; vertical-align: middle; }
    .contact-label { font-weight: bold; color: #475569; }
    .payment-section { margin-top: 12px; padding-top: 10px; border-top: 1px solid #e2e8f0; }
    .section-title { font-size: 15px; font-weight: bold; margin: 0 0 6px; color: #102233; }
    .muted { color: #64748b; font-size: 11px; margin: 0 0 8px; line-height: 1.45; }
    .banks-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .banks-table > tbody > tr > td { width: 33%; vertical-align: top; padding: 0 4px; }
    .bank-inner { width: 100%; border-collapse: collapse; border: 1px solid #dbeafe; }
    .bank-inner .bank-logo { text-align: center; font-weight: bold; color: #1d4ed8; padding: 8px; font-size: 12px; background: #fff; }
    .bank-inner .bank-body { background: #eff6ff; padding: 8px; font-size: 10px; line-height: 1.5; text-align: {{ $isRtl ? 'right' : 'left' }}; }
    .school-note { margin-top: 16px; font-size: 10px; color: #666; }
</style>
