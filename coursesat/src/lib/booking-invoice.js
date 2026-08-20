"use client";

import { formatCurrencyHtml, formatDate } from "@/lib/format";
import { getBackendOrigin, getImageUrl } from "@/lib/api";
import { invoiceLineDetail, invoiceLineLabel } from "@/lib/invoice-ar-labels";
import { prepareSarInvoiceIcons } from "@/lib/sar-icon-inline";
import { enrichBookingDetail } from "@/lib/booking-discount-lines";
import { SITE_CONTACT_EMAIL } from "@/lib/site-metadata";

const INVOICE_CONTACT_EMAIL = SITE_CONTACT_EMAIL;
const INVOICE_CONTACT_WHATSAPP = "+966 55 002 7268";
const INVOICE_ACCENT = "#40a6e6";

function graphikFontCss() {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const base = `${origin}/fonts/graphik-arabic`;
  return `
@font-face { font-family: "Graphik Arabic"; src: url("${base}/GraphikArabic-Regular.woff2") format("woff2"); font-weight: 400; font-style: normal; font-display: swap; }
@font-face { font-family: "Graphik Arabic"; src: url("${base}/GraphikArabic-Medium.woff2") format("woff2"); font-weight: 500; font-style: normal; font-display: swap; }
@font-face { font-family: "Graphik Arabic"; src: url("${base}/GraphikArabic-Semibold.woff2") format("woff2"); font-weight: 600; font-style: normal; font-display: swap; }
@font-face { font-family: "Graphik Arabic"; src: url("${base}/GraphikArabic-Bold.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: swap; }
`;
}

function invoiceFontFamily() {
  return `"Graphik Arabic", var(--font-graphik-arabic), sans-serif`;
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absAsset(path) {
  return resolveInvoiceAssetUrl(path);
}

function resolveInvoiceAssetUrl(path) {
  if (!path) return "";
  const trimmed = String(path).trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;

  const resolved = getImageUrl(trimmed) || trimmed;

  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    const storageIndex = resolved.indexOf("/storage/");
    if (storageIndex !== -1 && typeof window !== "undefined") {
      return `${window.location.origin}${resolved.slice(storageIndex)}`;
    }
    return resolved;
  }

  if (resolved.startsWith("/storage/")) {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${resolved}`;
    }
    return `${getBackendOrigin()}${resolved}`;
  }

  if (typeof window !== "undefined") {
    return `${window.location.origin}${resolved.startsWith("/") ? resolved : `/${resolved}`}`;
  }

  return resolved;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function fetchAsDataUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:")) return url;
  try {
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) return "";
    const blob = await response.blob();
    if (!blob.size) return "";
    return blobToDataUrl(blob);
  } catch {
    return "";
  }
}

async function prepareInlineInvoiceImages(booking) {
  const [courseSatLogo, sarIcons, schoolLogo, bankLogos] = await Promise.all([
    fetchAsDataUrl(resolveInvoiceAssetUrl("/assets/logo/logo.png")),
    prepareSarInvoiceIcons(),
    (async () => {
      const schoolPath = booking.school_logo || booking.course_image;
      return schoolPath ? fetchAsDataUrl(resolveInvoiceAssetUrl(schoolPath)) : "";
    })(),
    (async () => {
      const banks = Array.isArray(booking.payment_banks) ? booking.payment_banks : [];
      return Promise.all(
        banks.map((bank) =>
          bank.logo_url ? fetchAsDataUrl(resolveInvoiceAssetUrl(bank.logo_url)) : Promise.resolve(""),
        ),
      );
    })(),
  ]);

  return { courseSatLogo, schoolLogo, bankLogos, ...sarIcons };
}

function imgTag(src, alt, style) {
  if (!src) return "";
  const safeAlt = esc(alt);
  const safeSrc = esc(src);
  const safeStyle = style || "max-height:48px;max-width:140px;object-fit:contain";
  return `<img src="${safeSrc}" alt="${safeAlt}" style="${safeStyle}"/>`;
}

function lineLabel(line, isArabic) {
  return esc(invoiceLineLabel(line, isArabic));
}

function lineDetail(line, isArabic) {
  const detail = invoiceLineDetail(line, isArabic);
  return detail ? esc(detail) : "";
}

function invoiceCurrency(amount, currency, isArabic, inlineImages, accent = null, { struck = false } = {}) {
  const lang = isArabic ? "ar" : "en";
  const iconSrc =
    accent === "green"
      ? inlineImages?.sarIconGreen
      : accent === "blue"
        ? inlineImages?.sarIconBlue
        : inlineImages?.sarIconBlack;

  return formatCurrencyHtml(amount, currency, lang, { iconSrc: iconSrc || "", struck });
}

function amountTdStyle(isArabic) {
  return `text-align:${isArabic ? "left" : "right"};vertical-align:middle;`;
}

const INVOICE_INLINE_WAIVER_TYPES = new Set(["pickup", "material_books", "accommodation"]);

const PIONEERS_WAIVER_FREE_FOR = new Set(["pickup", "material_books", "accommodation"]);

function isPioneersWaiverDiscountLine(line) {
  if (!line || line.is_summary) return false;
  const key = String(line.key || "");
  if (key.startsWith("pioneers_waiver")) return true;
  return Boolean(line.freeFor && PIONEERS_WAIVER_FREE_FOR.has(line.freeFor));
}

function resolvePioneersWaiverFreeFor(line) {
  const key = String(line?.key || "");
  if (PIONEERS_WAIVER_FREE_FOR.has(key)) return key;
  return resolveFeeWaiverFreeFor(line);
}

function invoiceFreeWithDiscountLabel(isArabic, labels = {}) {
  return labels.free_with_discount || (isArabic ? "مجاني مع الخصم" : "Free with discount");
}

function resolveFeeWaiverFreeFor(line) {
  const key = String(line?.key || "");
  if (key === "pickup") return "pickup";
  if (key === "accommodation") return "accommodation";
  if (key === "material_books") return "material_books";
  if (line?.materialWaiver || /material|books|مواد|كتب/i.test(String(line?.label || ""))) {
    return "material_books";
  }
  return null;
}

function resolveDiscountWaiverFreeFor(line) {
  if (!line || line.is_summary) return null;

  const freeFor = String(line.freeFor || "").trim();
  if (INVOICE_INLINE_WAIVER_TYPES.has(freeFor)) {
    return freeFor;
  }

  // Only pioneers waiver rows — never school promos like accommodation_discount.
  const key = String(line.key || "").toLowerCase();
  if (!key.startsWith("pioneers_waiver")) {
    return null;
  }

  if (key.includes("pickup")) return "pickup";
  if (key.includes("material")) return "material_books";
  if (key.includes("accommodation")) return "accommodation";

  return null;
}

function partitionInvoiceDiscountLines(discountLines) {
  const inlineWaivers = new Set();
  const visibleDiscountLines = [];

  for (const line of discountLines) {
    if (line.is_summary) continue;
    const freeFor = resolveDiscountWaiverFreeFor(line);
    if (freeFor && INVOICE_INLINE_WAIVER_TYPES.has(freeFor)) {
      inlineWaivers.add(freeFor);
      continue;
    }
    visibleDiscountLines.push(line);
  }

  return { inlineWaivers, visibleDiscountLines };
}

function feeLineHasInlineWaiver(line, inlineWaivers) {
  const freeFor = resolveFeeWaiverFreeFor(line);
  return Boolean(freeFor && inlineWaivers.has(freeFor));
}

function resolveInlineWaiverDisplayAmount(line, inlineWaivers, discountLines) {
  const amount = Number(line?.amount);
  if (!Number.isNaN(amount) && amount > 0) return amount;

  const freeFor = resolveFeeWaiverFreeFor(line);
  if (!freeFor || !inlineWaivers.has(freeFor)) {
    return Number.isNaN(amount) ? 0 : amount;
  }

  const waiverLine = discountLines.find(
    (entry) => resolveDiscountWaiverFreeFor(entry) === freeFor && !entry.is_summary && Number(entry.amount) !== 0,
  );
  if (waiverLine) {
    return Math.abs(Number(waiverLine.amount));
  }

  return Number.isNaN(amount) ? 0 : amount;
}

function feeLineWaiverNote(line, inlineWaivers, isArabic, labels = {}) {
  const freeFor = resolveFeeWaiverFreeFor(line);
  if (!freeFor || !inlineWaivers.has(freeFor)) return "";
  // Keep on the same line as the fee title (e.g. Materials Fee (26 weeks) (Free with discount))
  return ` <span class="fee-waiver-note">(${esc(invoiceFreeWithDiscountLabel(isArabic, labels))})</span>`;
}

function isMaterialBooksFeeLine(line) {
  return line.key === "material_books" || /material|books|مواد|كتب/i.test(String(line.label || ""));
}

function isPickupFeeLine(line) {
  return line.key === "pickup";
}

function orderInvoiceFeeLines(lines) {
  const materialLine = lines.find(isMaterialBooksFeeLine) || null;
  const pickupLine = lines.find(isPickupFeeLine) || null;
  const otherLines = lines.filter((line) => !isMaterialBooksFeeLine(line) && !isPickupFeeLine(line));

  return [
    ...otherLines,
    ...(materialLine ? [materialLine] : []),
    ...(pickupLine ? [pickupLine] : []),
  ];
}

function joinInvoiceParts(parts, separator = " - ") {
  return parts.map((part) => String(part ?? "").trim()).filter(Boolean).join(separator);
}

function invoiceHeaderTitle(booking, isArabic) {
  const schoolEn = booking.school_name || "";
  const schoolAr = booking.school_ar_name || "";
  const cityEn = booking.city_name || "";
  const cityAr = booking.city_ar_name || "";

  if (isArabic) {
    const school = schoolAr || schoolEn;
    const city = cityAr || cityEn;
    const parts = [school, city];
    if (schoolEn && schoolEn !== school) parts.push(schoolEn);
    return joinInvoiceParts(parts);
  }

  return joinInvoiceParts([schoolEn || schoolAr, cityEn || cityAr]);
}

function invoiceHeaderTitleHtml(booking, isArabic) {
  const schoolEn = booking.school_name || "";
  const schoolAr = booking.school_ar_name || "";
  const cityEn = booking.city_name || "";
  const cityAr = booking.city_ar_name || "";
  const parts = isArabic
    ? [schoolAr || schoolEn, cityAr || cityEn, schoolEn !== (schoolAr || schoolEn) ? schoolEn : ""]
    : [schoolEn || schoolAr, cityEn || cityAr];

  const cells = parts
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .flatMap((part, index) => {
      const isAr = /[\u0600-\u06FF]/.test(part);
      const sep = index > 0
        ? `<td dir="ltr" style="font-weight:800;padding:0 5px;white-space:nowrap">-</td>`
        : "";
      const cell = isAr
        ? `<td dir="rtl" style="font-weight:800;padding:0;white-space:nowrap">${esc(part)}</td>`
        : `<td dir="ltr" style="font-weight:800;padding:0;white-space:nowrap;unicode-bidi:isolate">${esc(part)}</td>`;
      return [sep, cell];
    })
    .join("");

  // Arabic PDF/HTML: RTL table puts school AR on the right (read first), English LTR on the left.
  if (isArabic) {
    return `<table dir="rtl" cellspacing="0" cellpadding="0" style="margin:0 0 0 auto;border-collapse:collapse"><tr>${cells}</tr></table>`;
  }

  return parts
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .map((part) => `<span dir="ltr" style="unicode-bidi:isolate">${esc(part)}</span>`)
    .join('<span dir="ltr"> - </span>');
}

function invoiceHeaderSubtitle(booking, isArabic) {
  const city = isArabic ? booking.city_ar_name || booking.city_name : booking.city_name || booking.city_ar_name;
  const country = isArabic
    ? booking.country_ar_name || booking.country_name
    : booking.country_name || booking.country_ar_name;

  return joinInvoiceParts([city, country]);
}

export function buildBookingInvoiceHtml(booking, { isArabic = false, labels = {}, forPdf = false, inlineImages = null, copy = "student" } = {}) {
  if (!booking) return "";

  const isSchoolCopy = copy === "school";
  const isStudentNoDiscount = copy === "student_no_discount";
  const hidePioneersDiscounts = isSchoolCopy || isStudentNoDiscount;
  const L = (key, fallback) => labels[key] || fallback;
  const dir = isArabic ? "rtl" : "ltr";
  const lang = isArabic ? "ar" : "en";
  const currency = booking.currency || "SAR";
  const bookingId = booking.reference_no || booking.booking_id || booking.id || "-";
  const schoolName = isArabic
    ? booking.school_ar_name || booking.school_name
    : booking.school_name || booking.school_ar_name;
  const courseName = isArabic
    ? booking.course_ar_name || booking.course_name
    : booking.course_name || booking.course_ar_name;
  const total = booking.final_price ?? booking.total ?? 0;
  const studentName = booking.student_name || booking.contact_name || "-";
  const headerSubtitle = invoiceHeaderSubtitle(booking, isArabic);
  const courseSatLogo = inlineImages?.courseSatLogo || absAsset("/assets/logo/logo.png");
  const schoolLogoSrc = inlineImages?.schoolLogo || absAsset(booking.school_logo || booking.course_image);

  const bookingView = hidePioneersDiscounts ? booking : enrichBookingDetail(booking);
  const feeLines = orderInvoiceFeeLines(
    Array.isArray(bookingView.fee_lines) ? bookingView.fee_lines : [],
  );
  const allDiscountLines = Array.isArray(bookingView.discount_lines) ? bookingView.discount_lines : [];
  const { inlineWaivers, visibleDiscountLines } = hidePioneersDiscounts
    ? {
        inlineWaivers: new Set(),
        visibleDiscountLines: allDiscountLines.filter((line) => !line.is_summary),
      }
    : partitionInvoiceDiscountLines(allDiscountLines);
  const banks = Array.isArray(booking.payment_banks) ? booking.payment_banks : [];

  const feeTableRows = feeLines
    .map((line, index) => {
      const detail = lineDetail(line, isArabic);
      const label = lineLabel(line, isArabic);
      const detailHtml = detail
        ? `<div style="font-size:11px;line-height:1.35;color:#6b7280;margin-top:2px;font-weight:400;">${detail}</div>`
        : "";
      const waiverNote = feeLineWaiverNote(line, inlineWaivers, isArabic, labels);
      const hasWaiver = feeLineHasInlineWaiver(line, inlineWaivers);
      const displayAmount = hasWaiver
        ? resolveInlineWaiverDisplayAmount(line, inlineWaivers, allDiscountLines)
        : line.amount;
      const amountHtml = hasWaiver
        ? invoiceCurrency(displayAmount, currency, isArabic, inlineImages, null, { struck: true })
        : invoiceCurrency(line.amount, currency, isArabic, inlineImages);
      return `<tr>
        <td style="text-align:center;vertical-align:middle;">${index + 1}</td>
        <td style="vertical-align:middle;">${label}${detailHtml}${waiverNote}</td>
        <td dir="ltr" style="${amountTdStyle(isArabic)}">${amountHtml}</td>
      </tr>`;
    })
    .join("");

  const discountTableRows = visibleDiscountLines
    .map((line, index) => {
      const rowNumber = feeLines.length + index + 1;
      return `<tr class="discount-row">
        <td style="text-align:center;vertical-align:middle;">${rowNumber}</td>
        <td style="vertical-align:middle;">${lineLabel(line, isArabic)}</td>
        <td dir="ltr" style="${amountTdStyle(isArabic)}">${invoiceCurrency(line.amount, currency, isArabic, inlineImages, "green")}</td>
      </tr>`;
    })
    .join("");

  const totalDiscountAmount =
    booking.total_discount ??
    Math.abs(Number(allDiscountLines.find((line) => line.is_summary)?.amount || 0));

  const detailRowCount = feeLines.length > 0 ? feeLines.length : 1;
  const discountRowCount = visibleDiscountLines.length;
  const showSummaryDiscountRow = totalDiscountAmount > 0 && discountRowCount === 0;
  const summaryDiscountRowNumber = detailRowCount + 1;

  const tableBodyRows = feeTableRows
    || `<tr><td style="text-align:center;vertical-align:middle;">1</td><td style="vertical-align:middle;">${esc(courseName || "-")}</td><td dir="ltr" style="${amountTdStyle(isArabic)}">—</td></tr>`;

  const bankCards = banks
    .map((bank, index) => {
      const name = isArabic ? bank.ar_name || bank.name : bank.name || bank.ar_name;
      const beneficiary = isArabic ? bank.ar_beneficiary || bank.beneficiary : bank.beneficiary;
      const logoSrc = inlineImages?.bankLogos?.[index] || (bank.logo_url ? absAsset(bank.logo_url) : "");
      const logoHtml = logoSrc
        ? imgTag(logoSrc, name)
        : esc(bank.logo_text || name);
      return `<div class="bank-card"><div class="bank-logo">${logoHtml}</div><div class="bank-body"><div class="bank-row"><span>${L("beneficiary", isArabic ? "اسم المستفيد" : "Beneficiary")}: ${esc(beneficiary)}</span></div><div class="bank-row"><span>${L("account", isArabic ? "رقم الحساب" : "Account")}: ${esc(bank.account_number)}</span></div><div class="bank-row"><span>IBAN: ${esc(bank.iban)}</span></div></div></div>`;
    })
    .join("");

  const contactSection = !isSchoolCopy
    ? `<div class="contact-section">
      <h2 class="section-title">${L("contact_us", isArabic ? "تواصل معنا" : "Contact Us")}</h2>
      <p class="muted">${L("contact_hint", isArabic ? "إذا كنت بحاجة إلى مساعدة، يمكنك التواصل معنا عبر التفاصيل التالية" : "If you need help, you can contact us using the details below")}</p>
      <div class="contact-rows">
        <div class="contact-row"><span class="contact-label">${L("email", isArabic ? "البريد الإلكتروني" : "Email")}</span><span class="contact-value" dir="ltr">${INVOICE_CONTACT_EMAIL}</span></div>
        <div class="contact-row"><span class="contact-label">${L("whatsapp", isArabic ? "واتساب" : "WhatsApp")}</span><span class="contact-value" dir="ltr">${INVOICE_CONTACT_WHATSAPP}</span></div>
      </div>
    </div>`
    : "";

  const paymentSection = !isSchoolCopy && banks.length
    ? `<div class="payment-section">
        <h2 class="section-title">${L("payment_methods", isArabic ? "طرق الدفع" : "Payment Methods")}</h2>
        <p class="muted">${L("payment_hint", isArabic ? "يمكنك الدفع عن طريق الحوالة البنكية إلى أي من البنوك التالية" : "You can pay via bank transfer to any of the following banks")}</p>
        <div class="banks">${bankCards}</div>
      </div>`
    : "";

  const quotationNotice = !isSchoolCopy
    ? `<div class="invoice-quotation-note">
        <p>${isArabic
    ? L("quotation_notice_ar", "عرض تسعيره مبدأية للحجز والتاكيد.")
    : L("quotation_notice_en", "This is an initial quotation.")}</p>
      </div>`
    : "";

  const copyLabel = isSchoolCopy
    ? L("school_copy", isArabic ? "نسخة المدرسة" : "School Copy")
    : L("student_copy", isArabic ? "عرض سعر مبدئي" : "Initial Quotation");

  const bodyStyle = forPdf
    ? `margin:0;padding:0;background:#fff;color:#102233;font-family:${invoiceFontFamily()}`
    : `margin:0;padding:24px;background:#eef2f7;color:#102233;font-family:${invoiceFontFamily()}`;
  const pageStyle = forPdf
    ? "background:#fff;padding:28px 32px;width:794px;margin:0;border:none;border-radius:0;box-shadow:none;max-width:none"
    : "background:#fff;border:1px solid #e2e8f0;border-radius:24px;padding:28px 32px;max-width:920px;margin:0 auto;box-shadow:0 16px 50px rgba(15,23,42,.08)";

  const pdfVerticalFix = forPdf
    ? "td,th{vertical-align:middle;padding:6px 12px 16px 12px;overflow:visible}.card{padding:8px 12px 18px 12px}.contact-row{padding:8px 14px 16px 14px}.badge{padding:6px 14px 14px 14px}.inv-currency-wrap{align-items:flex-end;overflow:visible;padding-left:2px}.inv-sar-icon,.inv-currency-wrap img{padding:0;margin:0 0 -7px 0;vertical-align:bottom;display:inline-block;overflow:visible}"
    : "";

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8"/>
<title>${L("invoice_title", "Invoice")} ${esc(bookingId)}</title>
<style>
  ${graphikFontCss()}
  *{box-sizing:border-box} body{${bodyStyle}}
  .page{${pageStyle}}
  .header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:22px}
  .logos{display:flex;align-items:center;gap:16px}
  .logos img{height:44px;max-width:140px;object-fit:contain}
  .logos .divider{width:1px;height:36px;background:#cbd5e1}
  .title{font-size:18px;font-weight:800;margin:0 0 4px}
  .sub{color:#64748b;font-size:12px;margin:0}
  .copy-side{text-align:${isArabic ? "left" : "right"}}
  .badge{display:inline-flex;padding:8px 14px;background:#eef5ff;color:#0f6cc8;border-radius:12px;font-weight:700;font-size:13px;margin-top:8px}
  .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0 22px}
  .card{border:1px solid rgb(64, 166, 230);border-radius:14px;padding:12px;text-align:center}
  .card .label{color:${INVOICE_ACCENT};font-weight:700;font-size:12px;margin:0 0 6px}
  .card .value{margin:0;font-weight:800;font-size:16px}
  table{width:100%;border-collapse:collapse;margin-top:8px;table-layout:fixed}
  th{background:${INVOICE_ACCENT};color:#fff;padding:10px 12px;font-size:12px;text-align:${isArabic ? "right" : "left"}}
  th:first-child{text-align:center;width:48px}
  th:last-child{text-align:${isArabic ? "left" : "right"};width:140px}
  td{padding:10px 12px;font-size:13px;border-bottom:1px solid #e5e7eb;vertical-align:middle}
  tbody tr:nth-child(odd):not(.invoice-total) td{background:#fafbfd}
  tr.discount-row td{color:#16a34a}
  tr.invoice-total td{font-weight:800;color:${INVOICE_ACCENT};border-top:2px solid ${INVOICE_ACCENT};border-bottom:0;background:#fff !important;padding-bottom:8px}
  tr.invoice-total td:first-child{width:48px}
  tr.invoice-total td:last-child{text-align:${isArabic ? "left" : "right"};width:140px}
  .fee-waiver-note{color:#16a34a;font-weight:600;white-space:nowrap}
  .inv-struck-svg{display:inline-block;vertical-align:bottom;overflow:visible!important}
  .inv-struck-sar-svg{vertical-align:bottom}
  .invoice-quotation-note{text-align:center;margin:6px 0 2px;padding:0;color:#475569;font-size:17px;line-height:1.45;font-weight:600}
  .invoice-quotation-note p{margin:0}
  .contact-section{margin-top:12px;padding-top:0;border-top:none;page-break-inside:avoid}
  .contact-rows{display:flex;flex-direction:row;gap:8px}
  .contact-row{flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;font-size:13px}
  .contact-label{font-weight:700;color:#475569}
  .contact-value{font-weight:700;color:#102233}
  ${pdfVerticalFix}
  .payment-section{margin-top:18px;padding-top:18px;border-top:1px solid #e2e8f0;page-break-inside:avoid}
  .section-title{font-size:16px;font-weight:800;margin:0 0 10px}
  .muted{color:#64748b;font-size:12px;margin:0 0 12px;line-height:1.5}
  .banks{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
  .bank-card{border:1px solid #dbeafe;border-radius:14px;overflow:hidden;background:#fff;page-break-inside:avoid}
  .bank-logo{height:60px;display:flex;align-items:center;justify-content:center;font-weight:800;color:#1d4ed8;background:#fff;padding:8px;text-align:center;font-size:12px}
  .bank-body{background:#eff6ff;padding:10px;font-size:10px;line-height:1.6}
  @media print{
    @page{size:A4;margin:10mm}
    body{background:#fff;padding:0}
    .page{box-shadow:none;border:none;border-radius:0;margin:0;max-width:none;padding:12mm 14mm;page-break-after:avoid;page-break-inside:avoid}
    .banks{grid-template-columns:repeat(3,1fr);gap:8px}
    .bank-logo{height:52px}
  }
</style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div>
        <div class="logos">
          ${imgTag(courseSatLogo, "CourseEnglish", "height:44px;max-width:140px;object-fit:contain")}
          ${schoolLogoSrc ? `<div class="divider"></div>${imgTag(schoolLogoSrc, schoolName, "height:44px;max-width:140px;object-fit:contain")}` : ""}
        </div>
        <div class="title" style="margin-top:16px;line-height:1.35;text-align:${isArabic ? "right" : "left"}">${invoiceHeaderTitleHtml(booking, isArabic)}</div>
        <p class="sub">${esc(headerSubtitle)}</p>
      </div>
      <div class="copy-side">
        <p class="title">${copyLabel}</p>
      </div>
    </div>
    <div class="summary">
      <div class="card"><p class="label">${L("student_name", isArabic ? "اسم الطالب" : "Student Name")}</p><p class="value">${esc(studentName)}</p></div>
      <div class="card"><p class="label">${L("start_date", "Start Date")}</p><p class="value">${esc(formatDate(booking.start_date))}</p></div>
      <div class="card"><p class="label">${L("booking_no", "Booking #")}</p><p class="value">${esc(bookingId)}</p></div>
    </div>
    <table>
      <thead><tr><th>#</th><th>${L("booking_summary", isArabic ? "ملخص الحجز" : "Booking Summary")}</th><th>${L("total", "Total")}</th></tr></thead>
      <tbody>
        ${tableBodyRows}
        ${discountTableRows}
        ${showSummaryDiscountRow ? `<tr class="discount-row"><td style="text-align:center;vertical-align:middle;">${summaryDiscountRowNumber}</td><td style="vertical-align:middle;">${L("total_discount", isArabic ? "اجمالي الخصم" : "Total Discount")}</td><td dir="ltr" style="${amountTdStyle(isArabic)}">${invoiceCurrency(-1 * totalDiscountAmount, currency, isArabic, inlineImages, "green")}</td></tr>` : ""}
        <tr class="invoice-total">
          <td></td>
          <td style="vertical-align:middle;">${L("grand_total", isArabic ? "الاجمالي ( السعر شامل جميع الرسوم )" : "Total (includes all fees)")}</td>
          <td dir="ltr" style="${amountTdStyle(isArabic)}">${invoiceCurrency(total, currency, isArabic, inlineImages, "blue")}</td>
        </tr>
      </tbody>
    </table>
    ${quotationNotice}
    ${contactSection}
    ${paymentSection}
  </div>
</body>
</html>`;
}

export async function buildBookingInvoiceHtmlAsync(booking, options = {}) {
  const inlineImages = await prepareInlineInvoiceImages(booking);
  return buildBookingInvoiceHtml(booking, { ...options, inlineImages });
}

/** Strip Pioneers fee waivers for student invoices that should match school pricing. */
export function buildNoDiscountInvoiceView(detail) {
  if (!detail) return null;

  const enriched = enrichBookingDetail(detail);
  const pioneersWaivers = (enriched.discount_lines || []).filter(isPioneersWaiverDiscountLine);
  const discountLines = (enriched.discount_lines || []).filter((line) => !isPioneersWaiverDiscountLine(line));

  const feeLines = (enriched.fee_lines || []).map((line) => {
    const freeFor = resolvePioneersWaiverFreeFor(line);
    if (!freeFor || !PIONEERS_WAIVER_FREE_FOR.has(freeFor)) return line;

    const waiver = pioneersWaivers.find((entry) => entry.freeFor === freeFor);
    const restoredAmount = Number(line.amount) > 0
      ? Number(line.amount)
      : Math.abs(Number(waiver?.amount || 0));

    if (restoredAmount <= 0) return line;
    return { ...line, amount: restoredAmount };
  });

  const feeTotal = feeLines.reduce((sum, line) => sum + Number(line.amount || 0), 0);
  const discountTotal = discountLines
    .filter((line) => !line.is_summary)
    .reduce((sum, line) => sum + Number(line.amount || 0), 0);
  const finalTotal = Math.max(0, Math.round((feeTotal + discountTotal) * 100) / 100);

  return {
    ...enriched,
    fee_lines: feeLines,
    discount_lines: discountLines,
    final_price: finalTotal,
    total: finalTotal,
    total_discount: Math.abs(discountTotal) || undefined,
  };
}

export function mergeStudentNoDiscountInvoicePayload(detail, schoolDetail, booking = {}) {
  const pricingSource = schoolDetail || buildNoDiscountInvoiceView(detail);
  if (!pricingSource) return null;

  return {
    ...detail,
    ...pricingSource,
    reference_no: pricingSource.reference_no || detail?.reference_no || booking?.reference_no,
    student_name: pricingSource.student_name || detail?.student_name || booking?.contact_name,
    currency:
      pricingSource.currency
      || pricingSource.display_currency
      || detail?.currency
      || detail?.display_currency
      || booking?.display_currency
      || "SAR",
    final_price: pricingSource.final_price ?? pricingSource.total ?? detail?.final_price ?? detail?.total,
    total: pricingSource.total ?? pricingSource.final_price ?? detail?.total ?? detail?.final_price,
    payment_banks: detail?.payment_banks || pricingSource.payment_banks || [],
  };
}

export function slugifyInvoiceFilenamePart(value) {
  return String(value ?? "")
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "student";
}

export function buildStudentInvoiceFilename(studentName, referenceNo, lang) {
  const nameSlug = slugifyInvoiceFilenamePart(studentName);
  const ref = String(referenceNo || "booking").trim();
  return `${nameSlug}-${ref}.pdf`;
}

export function buildStudentNoDiscountInvoiceFilename(studentName, referenceNo, lang) {
  const nameSlug = slugifyInvoiceFilenamePart(studentName);
  const ref = String(referenceNo || "booking").trim();
  return `${nameSlug}-${ref}.pdf`;
}

export function buildSchoolInvoiceFilename(referenceNo) {
  const ref = String(referenceNo || "booking").trim();
  return `${ref}.pdf`;
}


/** @typedef {"en"|"ar"} InvoiceLang */

/** @type {Record<InvoiceLang, Record<string, string>>} */
export const BOOKING_INVOICE_LABELS = {
  en: {
    view_invoice: "View invoice",
    student_copy: "Initial Quotation",
    school_copy: "School Copy",
    school_note:
      "For partner school use only. Internal pricing copy — commissions, referrals, and Pioneers discounts are excluded.",
    total: "Total",
    student_name: "Student Name",
    start_date: "Start Date",
    booking_no: "Booking #",
    course_name: "Course",
    booking_summary: "Booking Summary",
    total_discount: "Total Discount",
    grand_total: "Total (includes all fees)",
    payment_methods: "Payment Methods",
    payment_hint: "You can pay via bank transfer to any of the following banks",
    beneficiary: "Beneficiary",
    account: "Account",
    contact_us: "Contact Us",
    contact_hint: "If you need help, you can contact us using the details below",
    email: "Email",
    whatsapp: "WhatsApp",
    quotation_notice_ar: "عرض تسعيره مبدأية للحجز والتاكيد.",
    quotation_notice_en: "This is an initial quotation.",
    free_with_discount: "Free with discount",
  },
  ar: {
    view_invoice: "عرض الفاتورة",
    student_copy: "عرض سعر مبدئي",
    school_copy: "نسخة المدرسة",
    school_note:
      "للاستخدام من قبل المدرسة الشريكة فقط. نسخة التسعير الداخلية — لا تشمل عمولات أو إحالات أو خصومات Pioneers.",
    total: "المبلغ الإجمالي",
    student_name: "اسم الطالب",
    start_date: "تاريخ البدء",
    booking_no: "رقم الحجز",
    course_name: "اسم الدورة",
    booking_summary: "ملخص الحجز",
    total_discount: "اجمالي الخصم",
    grand_total: "الاجمالي ( السعر شامل جميع الرسوم )",
    payment_methods: "طرق الدفع",
    payment_hint: "يمكنك الدفع عن طريق الحوالة البنكية إلى أي من البنوك التالية",
    beneficiary: "اسم المستفيد",
    account: "رقم الحساب",
    contact_us: "تواصل معنا",
    contact_hint: "إذا كنت بحاجة إلى مساعدة، يمكنك التواصل معنا عبر التفاصيل التالية",
    email: "البريد الإلكتروني",
    whatsapp: "واتساب",
    quotation_notice_ar: "عرض تسعيره مبدأية للحجز والتاكيد.",
    quotation_notice_en: "This is an initial quotation.",
    free_with_discount: "مجاني مع الخصم",
  },
};

/** @param {InvoiceLang|string} lang */
export function getBookingInvoiceLabels(lang = "en", overrides = {}) {
  const key = lang === "ar" ? "ar" : "en";
  return { ...BOOKING_INVOICE_LABELS[key], ...overrides };
}

const A4_WIDTH_PX = 794;

function waitForDocumentImages(doc) {
  const images = Array.from(doc?.querySelectorAll("img") ?? []);
  return Promise.all(
    images.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
    ),
  );
}

function waitForDocumentFonts(doc) {
  const fonts = doc?.fonts;
  if (!fonts?.ready) return Promise.resolve();
  return fonts.ready.catch(() => undefined);
}

/** html2canvas draws text too low — use bottom padding (not top) in PDF capture only. */
function patchPdfTextVerticalPosition(clonedDoc) {
  clonedDoc.querySelectorAll("td, th").forEach((cell) => {
    const isStruckAmount = Boolean(cell.querySelector(".inv-struck-svg"));
    cell.style.paddingTop = isStruckAmount ? "10px" : "6px";
    cell.style.paddingBottom = isStruckAmount ? "10px" : "16px";
    cell.style.verticalAlign = "middle";
  });

  clonedDoc.querySelectorAll(".card").forEach((card) => {
    card.style.paddingTop = "8px";
    card.style.paddingBottom = "18px";
  });

  clonedDoc.querySelectorAll(".contact-row").forEach((row) => {
    row.style.paddingTop = "8px";
    row.style.paddingBottom = "16px";
  });

  clonedDoc.querySelectorAll(".badge").forEach((badge) => {
    badge.style.paddingTop = "6px";
    badge.style.paddingBottom = "14px";
  });

  clonedDoc.querySelectorAll(".inv-currency-wrap").forEach((wrap) => {
    wrap.style.alignItems = "flex-end";
    wrap.style.overflow = "visible";
    wrap.style.paddingLeft = "2px";
  });

  clonedDoc.querySelectorAll(".inv-sar-icon, .inv-currency-wrap img").forEach((img) => {
    img.style.padding = "0";
    img.style.marginTop = "0";
    img.style.marginLeft = "0";
    img.style.marginRight = "0";
    img.style.marginBottom = "-7px";
    img.style.display = "inline-block";
    img.style.verticalAlign = "bottom";
    img.style.overflow = "visible";
  });
}

export async function downloadBookingInvoice(booking, options = {}) {
  if (typeof window === "undefined" || !booking) return;

  const [{ jsPDF }, html2canvasModule] = await Promise.all([import("jspdf"), import("html2canvas")]);
  const html2canvas = html2canvasModule.default;
  const inlineImages = await prepareInlineInvoiceImages(booking);
  const html = buildBookingInvoiceHtml(booking, { ...options, forPdf: true, inlineImages, copy: options.copy || "student" });

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = `${A4_WIDTH_PX}px`;
  iframe.style.height = "1200px";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) return;

    doc.open();
    doc.write(html);
    doc.close();

    await waitForDocumentFonts(doc);
    await waitForDocumentImages(doc);

    const page = doc.querySelector(".page");
    if (!page) return;

    const canvas = await html2canvas(page, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: A4_WIDTH_PX,
      windowWidth: A4_WIDTH_PX,
      onclone: (clonedDoc) => {
        patchPdfTextVerticalPosition(clonedDoc);
      },
    });

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgData = canvas.toDataURL("image/png");

    let renderWidth = pageWidth;
    let renderHeight = (canvas.height / canvas.width) * renderWidth;

    if (renderHeight > pageHeight) {
      renderHeight = pageHeight;
      renderWidth = (canvas.width / canvas.height) * renderHeight;
    }

    pdf.addImage(imgData, "PNG", 0, 0, renderWidth, renderHeight);

    const idPart = booking.reference_no || booking.booking_id || booking.id || "invoice";
    const filename = options.filename || `${idPart}.pdf`;
    pdf.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
  } finally {
    document.body.removeChild(iframe);
  }
}
