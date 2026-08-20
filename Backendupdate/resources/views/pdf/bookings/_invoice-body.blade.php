@php
    $t = $invoice['t'] ?? [];
    $locale = $invoice['locale'] ?? 'en';
    $currency = $invoice['currency'] ?? ($invoice['currency_display'] ?? 'SAR');
    $fmt = fn($amount) => \App\Support\PdfInvoiceLocale::formatAmount((float) $amount, (string) $currency, (string) $locale);
    $feeLines = $invoice['fee_lines'] ?? [];
    $discountLines = collect($invoice['discount_lines'] ?? [])->filter(fn($l) => empty($l['is_summary']));
    $totalDiscount = (float) ($invoice['total_discount'] ?? 0);
    $showSummaryDiscount = $totalDiscount > 0 && $discountLines->isEmpty();
    $rowNum = count($feeLines);
    $isRtl = $locale === 'ar';
    $textAlignOpposite = $isRtl ? 'left' : 'right';
    $copyLabel = $invoice['copy_label'] ?? ($t['copy_label'] ?? 'Initial Quotation');
    $isSchoolCopy = ($invoice['copy'] ?? 'student') === 'school';
    $headerTitle = $invoice['header_title'] ?? ($invoice['school_name'] ?? '');
    $headerTitleParts = $invoice['header_title_parts'] ?? array_values(array_filter(explode(' - ', $headerTitle)));
    $headerSubtitle = $invoice['header_subtitle'] ?? '';
    $studentName = $invoice['student_name'] ?? '—';
    $brandLogo = \App\Support\PdfInvoiceImage::fit($invoice['brand_logo_path'] ?? null, 160, 48, $invoice['brand_label'] ?? 'Course English');
    $schoolLogo = \App\Support\PdfInvoiceImage::fit($invoice['school_logo_path'] ?? null, 120, 48, 'School');
@endphp
@php
    $logoCells = [];
    $logoGap = '<td class="logo-gap" style="width:12px;"></td>';
    $logoCellStyle = 'vertical-align:bottom;direction:ltr;text-align:left;overflow:visible;padding:0;';
    if ($brandLogo) {
        $logoCells['brand'] = '<td class="logo-brand" dir="ltr" style="'.$logoCellStyle.'width:'.$brandLogo['width'].'px;">'.$brandLogo['html'].'</td>';
    } else {
        $logoCells['brand'] = '<td class="logo-brand" dir="ltr" style="'.$logoCellStyle.'"><strong style="font-size:16px;color:#40a6e6">'.e($invoice['brand_label'] ?? 'Pioneers Edu').'</strong></td>';
    }
    if ($schoolLogo) {
        $logoCells['school'] = '<td class="logo-school" dir="ltr" style="'.$logoCellStyle.'width:'.$schoolLogo['width'].'px;">'.$schoolLogo['html'].'</td>';
    }
    $logoRow = ($isRtl && isset($logoCells['school']))
        ? $logoCells['school'].$logoGap.$logoCells['brand']
        : $logoCells['brand'].(isset($logoCells['school']) ? $logoGap.$logoCells['school'] : '');
@endphp
@if($isRtl)
    <table class="header-table" dir="ltr" width="100%">
        <tr>
            <td class="header-copy" style="width:38%;text-align:left;vertical-align:top;">
                <p class="copy-label ar-text" dir="rtl" style="font-family:graphikarabic,dejavusans;text-align:left;">{{ $copyLabel }}</p>
            </td>
            <td class="header-brand" style="width:62%;text-align:right;vertical-align:top;">
                <table dir="ltr" align="right" cellspacing="0" cellpadding="0">
                    <tr>
                        <td style="text-align:right;padding:0;">
                            <table class="logos-table" dir="ltr" align="right" cellspacing="0" cellpadding="0">
                                <tr>{!! $logoRow !!}</tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="height:16px;font-size:1px;line-height:16px;padding:0;">&nbsp;</td>
                    </tr>
                    <tr>
                        <td style="text-align:right;padding:0;">
                            {{-- dir=rtl: first cells sit on the right so reading order is Arabic → English --}}
                            <table class="header-names" dir="rtl" align="right" cellspacing="0" cellpadding="0">
                                <tr>
                                    @foreach($headerTitleParts as $index => $part)
                                        @php
                                            $isArabicPart = (bool) preg_match('/\p{Arabic}/u', $part);
                                        @endphp
                                        @if($index > 0)
                                            <td dir="ltr" class="title en-text" style="font-family:dejavusans,graphikarabic;font-weight:bold;font-size:16px;color:#102233;padding:0 5px;white-space:nowrap;">-</td>
                                        @endif
                                        @if($isArabicPart)
                                            <td dir="rtl" class="title ar-text" style="font-family:graphikarabic,dejavusans;font-weight:bold;font-size:16px;color:#102233;padding:0;white-space:nowrap;">{{ $part }}</td>
                                        @else
                                            <td dir="ltr" class="title en-text" style="font-family:dejavusans,graphikarabic;font-weight:bold;font-size:16px;color:#102233;padding:0;white-space:nowrap;">{!! "\u{202A}".e($part)."\u{202C}" !!}</td>
                                        @endif
                                    @endforeach
                                </tr>
                            </table>
                        </td>
                    </tr>
                    @if($headerSubtitle !== '')
                        <tr>
                            <td dir="rtl" class="sub ar-text" style="font-family:graphikarabic,dejavusans;text-align:right;padding-top:4px;">{{ $headerSubtitle }}</td>
                        </tr>
                    @endif
                </table>
            </td>
        </tr>
    </table>
@else
    <table class="header-table" width="100%">
        <tr>
            <td class="header-brand" style="width:62%">
                <table class="logos-table" cellspacing="0" cellpadding="0">
                    <tr>{!! $logoRow !!}</tr>
                </table>
                <p class="title" style="margin-top:16px;line-height:1.35;">{{ $headerTitle }}</p>
                @if($headerSubtitle !== '')
                    <p class="sub" style="margin-top:4px;line-height:1.3;">{{ $headerSubtitle }}</p>
                @endif
            </td>
            <td class="header-copy" style="width:38%;text-align:right">
                <p class="copy-label">{{ $copyLabel }}</p>
            </td>
        </tr>
    </table>
@endif

    <table class="cards-wrap" width="100%" cellspacing="8" cellpadding="0">
        <tr>
            <td width="33%" valign="top">
                <table class="info-card" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                        <td>
                            <p class="card-label">{{ $t['student_name_label'] ?? 'Student Name' }}</p>
                            <p class="card-value">{{ $studentName !== '' ? $studentName : '—' }}</p>
                        </td>
                    </tr>
                </table>
            </td>
            <td width="33%" valign="top">
                <table class="info-card" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                        <td>
                            <p class="card-label">{{ $t['start_date_label'] ?? 'Start Date' }}</p>
                            <p class="card-value"><span class="amount">{{ $invoice['start_date'] ?? '—' }}</span></p>
                        </td>
                    </tr>
                </table>
            </td>
            <td width="33%" valign="top">
                <table class="info-card" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                        <td>
                            <p class="card-label">{{ $invoice['reference_label'] ?? ($t['reference_label'] ?? 'Booking #') }}</p>
                            <p class="card-value"><span class="amount">{{ $invoice['reference_no'] ?? '' }}</span></p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <table class="fees">
        <thead>
            <tr>
                <th class="col-index">{{ $t['column_index'] ?? '#' }}</th>
                <th class="col-desc">{{ $t['summary_heading'] ?? 'Booking Summary' }}</th>
                <th class="col-total">{{ $t['column_total'] ?? 'Total' }}</th>
            </tr>
        </thead>
        <tbody>
            @forelse($feeLines as $index => $line)
                @php
                    $isWaived = !empty($line['waived']) || !empty($line['free_with_discount']);
                    $lineAmount = (float) ($line['amount'] ?? 0);
                @endphp
                <tr>
                    <td class="col-index"><span class="ltr">{{ $index + 1 }}</span></td>
                    <td class="col-desc">
                        {{ $line['label'] ?? 'Item' }}
                        @if($isWaived)
                            <span class="fee-waiver-note" style="color:#16a34a;font-weight:600;">({{ $line['free_with_discount_label'] ?? ($t['free_with_discount'] ?? 'Free with discount') }})</span>
                        @endif
                        @if(!empty($line['detail']))
                            <div style="font-size:10px;line-height:1.35;color:#6b7280;margin-top:2px;">{{ $line['detail'] }}</div>
                        @endif
                    </td>
                    <td class="col-total" style="text-align:{{ $textAlignOpposite }}">
                        @if($isWaived)
                            <span class="amount" style="text-decoration:line-through;color:#94a3b8;">{{ $fmt($lineAmount) }}</span>
                        @else
                            <span class="amount">{{ $fmt($lineAmount) }}</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr><td class="col-index"><span class="ltr">1</span></td><td class="col-desc">{{ $invoice['course_name'] ?? 'Course' }}</td><td class="col-total" style="text-align:{{ $textAlignOpposite }}">—</td></tr>
            @endforelse
            @foreach($discountLines as $index => $line)
                <tr class="discount-row">
                    <td class="col-index"><span class="ltr">{{ count($feeLines) + $index + 1 }}</span></td>
                    <td class="col-desc">{{ $line['label'] ?? 'Discount' }}</td>
                    <td class="col-total" style="text-align:{{ $textAlignOpposite }}"><span class="amount">{{ $fmt($line['amount'] ?? 0) }}</span></td>
                </tr>
            @endforeach
            @if($showSummaryDiscount)
                <tr class="discount-row">
                    <td class="col-index"><span class="ltr">{{ $rowNum + 1 }}</span></td>
                    <td class="col-desc">{{ $t['total_discount'] ?? 'Total Discount' }}</td>
                    <td class="col-total" style="text-align:{{ $textAlignOpposite }}"><span class="amount">{{ $fmt(-1 * $totalDiscount) }}</span></td>
                </tr>
            @endif
            <tr class="invoice-total">
                <td class="col-index"></td>
                <td class="col-desc">{{ $t['total_includes_fees'] ?? 'Total (includes all fees)' }}</td>
                <td class="col-total" style="text-align:{{ $textAlignOpposite }}"><span class="amount">{{ $fmt($invoice['total'] ?? 0) }}</span></td>
            </tr>
        </tbody>
    </table>

    @if(! $isSchoolCopy)
        <p class="invoice-quotation-note">{{ $t['quotation_notice'] ?? 'This is an initial quotation.' }}</p>
    @endif

    @if($invoice['show_contact'] ?? false)
        <div class="contact-section">
            <h2 class="section-title">{{ $t['contact_us'] ?? 'Contact Us' }}</h2>
            <p class="muted">{{ $t['contact_hint'] ?? 'If you need help, you can contact us using the details below' }}</p>
            <table class="contact-table" width="100%" cellspacing="8" cellpadding="0">
                <tr>
                    <td class="contact-row" width="50%">
                        <span class="contact-label">{{ $t['email'] ?? 'Email' }}</span>
                        &nbsp;<span class="ltr">booking@courseenglish.com</span>
                    </td>
                    <td class="contact-row" width="50%">
                        <span class="contact-label">{{ $t['whatsapp'] ?? 'WhatsApp' }}</span>
                        &nbsp;<span class="ltr">+966 55 002 7268</span>
                    </td>
                </tr>
            </table>
        </div>
    @endif

    @if($invoice['show_payment'] ?? false)
        <div class="payment-section">
            <h2 class="section-title">{{ $t['payment_methods'] ?? 'Payment Methods' }}</h2>
            <p class="muted">{{ $t['payment_hint'] ?? 'You can pay via bank transfer to any of the following banks' }}</p>
            <table class="banks-table" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                    @foreach($invoice['banks'] ?? [] as $bank)
                        <td>
                            <table class="bank-inner" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td class="bank-logo">
                                        @if(!empty($bank['logo_path']))
                                            {!! \App\Support\PdfInvoiceImage::tag($bank['logo_path'], 110, 36, $bank['name'] ?? '') !!}
                                        @else
                                            {{ $bank['logo_text'] ?? $bank['name'] }}
                                        @endif
                                    </td>
                                </tr>
                                <tr>
                                    <td class="bank-body">
                                        {{ $t['beneficiary'] ?? 'Beneficiary' }}: {{ $bank['beneficiary'] ?? '' }}<br>
                                        {{ $t['account'] ?? 'Account' }}: <span class="ltr">{{ $bank['account_number'] ?? '' }}</span><br>
                                        {{ $t['iban'] ?? 'IBAN' }}: <span class="ltr">{{ $bank['iban'] ?? '' }}</span>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    @endforeach
                </tr>
            </table>
        </div>
    @endif

    @if($isSchoolCopy)
        <p class="school-note">{{ $t['school_note'] ?? '' }}</p>
    @endif
