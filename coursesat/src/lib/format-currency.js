/* eslint-disable @next/next/no-img-element */

import { sarInlineIconHtml, SAR_ICON_PATH_MAIN, SAR_ICON_PATH_TAIL } from "@/lib/sar-icon-inline";

export function getCoursePrice(course, currency, type = "new") {
  if (!course || !currency) return null;

  const prices = course?.prices?.[type];
  if (prices && prices[currency] != null) {
    return prices[currency];
  }

  const suffix = currency.toLowerCase();
  const legacyKey =
    type === "old"
      ? `price_old_${suffix}`
      : type === "from"
        ? `price_from_${suffix}`
        : `price_new_${suffix}`;

  if (course?.[legacyKey] != null) {
    return course[legacyKey];
  }

  const altKey =
    type === "old"
      ? `old_price_${suffix}`
      : type === "new"
        ? `price_${suffix}`
        : null;

  if (altKey && course?.[altKey] != null) {
    return course[altKey];
  }

  if (type === "new") {
    return course?.price ?? course?.price_new ?? null;
  }

  if (type === "from") {
    return course?.price_from ?? course?.priceFrom ?? null;
  }

  return course?.old_price ?? course?.price_old ?? null;
}

/** Resolve amount + currency for display when preferred currency may be missing from API maps. */
export function resolveCourseDisplayPrice(course, preferredCurrency, type = "new") {
  const preferred = String(preferredCurrency || "GBP").toUpperCase();
  let amount = getCoursePrice(course, preferred, type);
  let displayCurrency = preferred;

  if (amount == null) {
    const base = String(
      course?.base_currency || course?.currency_code || course?.currency || "GBP",
    ).toUpperCase();
    amount = getCoursePrice(course, base, type);
    if (amount == null && type === "new") {
      amount = course?.price ?? course?.price_new ?? null;
    }
    if (amount == null && type === "old") {
      amount = course?.old_price ?? course?.price_old ?? null;
    }
    if (amount != null) {
      displayCurrency = base;
    }
  }

  return { amount, currency: displayCurrency };
}

export function hasDiscountedCoursePrice(course, currency) {
  const newPrice = getCoursePrice(course, currency, "new");
  const oldPrice = getCoursePrice(course, currency, "old");
  return oldPrice != null && newPrice != null && Number(oldPrice) > Number(newPrice);
}

/** Percentage off for listing/sort (0 when no real discount). */
export function getCourseDiscountPercent(course, currency) {
  const newPrice = Number(getCoursePrice(course, currency, "new") ?? 0);
  const oldPrice = Number(getCoursePrice(course, currency, "old") ?? 0);

  if (oldPrice > newPrice && newPrice >= 0) {
    return Math.round(((oldPrice - newPrice) / oldPrice) * 100);
  }

  const explicit = Number(
    course?.discount_percent ?? course?.promotion_percentage ?? course?.discountPercentage ?? 0
  );
  return Number.isFinite(explicit) && explicit > 0 ? Math.round(explicit) : 0;
}

export function formatPriceAmount(value) {
  if (value === null || value === undefined || value === "") return null;

  const amount = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (Number.isNaN(amount)) return null;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function isCurrencyAfterAmount(language) {
  return language === "ar";
}

export function formatCurrencyText(value, currency = "SAR", language = "en") {
  const formatted = formatPriceAmount(value);
  if (formatted == null) return "-";

  const after = isCurrencyAfterAmount(language);
  const code = String(currency || "SAR").toUpperCase();

  if (code === "GBP") {
    return after ? `${formatted} £` : `£${formatted}`;
  }

  if (code === "SAR") {
    const label = language === "ar" ? "ريال" : "SAR";
    return after ? `${formatted} ${label}` : `${label} ${formatted}`;
  }

  return after ? `${formatted} ${code}` : `${code} ${formatted}`;
}

export function getCurrencyDisplay(currencyCode, activeCurrency) {
  const code = String(currencyCode || "").toUpperCase();

  if (code === "SAR") {
    return {
      type: "icon",
      light: "/assets/sar.svg",
      dark: "/assets/sar-black.svg",
    };
  }

  if (code === "GBP") {
    return {
      type: "symbol",
      symbol: "£",
      light: "/assets/gbp.svg",
      dark: "/assets/gbp-black.svg",
    };
  }

  if (activeCurrency?.symbol) {
    return { type: "symbol", symbol: activeCurrency.symbol };
  }

  if (activeCurrency?.icon_light) {
    return {
      type: "icon",
      light: activeCurrency.icon_light,
      dark: activeCurrency.icon_dark || activeCurrency.icon_light,
    };
  }

  return { type: "code", symbol: code };
}

function formatInvoiceAmountText(value, language = "en") {
  if (value === null || value === undefined || value === "") return null;

  const amount = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (Number.isNaN(amount)) return null;

  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));

  if (rounded < 0 && language === "ar") {
    return `${formatted}-`;
  }

  return formatted;
}

const INVOICE_MINUS_STYLE =
  "font-size:13px;line-height:13px;height:13px;display:inline-flex;align-items:flex-end;margin:0;padding:0;unicode-bidi:isolate;";

const INVOICE_SAR_ICON_STYLE =
  "height:13px;max-height:13px;width:auto;display:inline-block;vertical-align:bottom;margin:0;padding:0;border:0;flex-shrink:0;overflow:visible;";

const INVOICE_AMOUNT_STYLE =
  "font-size:13px;line-height:13px;height:13px;display:inline-flex;align-items:flex-end;margin:0;padding:0;unicode-bidi:isolate;";

const INVOICE_CURRENCY_GROUP_STYLE =
  "display:inline-flex;align-items:flex-end;gap:4px;height:13px;line-height:13px;white-space:nowrap;vertical-align:bottom;unicode-bidi:isolate;overflow:visible;";

const INVOICE_GBP_SYMBOL_STYLE =
  "font-size:13px;line-height:13px;height:13px;display:inline-flex;align-items:flex-end;margin:0;padding:0;flex-shrink:0;unicode-bidi:isolate;";

const INVOICE_STRUCK_COLOR = "#102233";

const STRUCK_SAR_ICON_HEIGHT = 13;
const STRUCK_SAR_ICON_WIDTH = Math.max(1, Math.round(STRUCK_SAR_ICON_HEIGHT * (350 / 480)));
const STRUCK_SAR_ICON_GAP = 4;
const STRUCK_SAR_VIEWBOX_X = 195;
const STRUCK_SAR_VIEWBOX_H = 480;

function escapeSvgText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function measureStruckLabelWidth(label) {
  let width = 0;
  for (const ch of String(label)) {
    if (ch === "£") width += 8;
    else if (ch === " ") width += 3.5;
    else if (ch === ",") width += 4;
    else if (ch === "-") width += 4.5;
    else if (/\d/.test(ch)) width += 7.8;
    else width += 7;
  }
  return Math.ceil(width);
}

function buildStruckPriceHtml(label) {
  const text = escapeSvgText(label);
  const textWidth = measureStruckLabelWidth(label);
  const lineEnd = textWidth + 2;
  const width = textWidth + 6;
  const lineY = 7;
  return `<svg class="inv-struck-svg" xmlns="http://www.w3.org/2000/svg" width="${width}" height="15" viewBox="0 0 ${width} 15" overflow="visible" style="display:inline-block;vertical-align:bottom;overflow:visible" aria-hidden="true" direction="ltr"><text x="0" y="11" direction="ltr" unicode-bidi="embed" font-size="13" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" fill="${INVOICE_STRUCK_COLOR}">${text}</text><line x1="0" y1="${lineY}" x2="${lineEnd}" y2="${lineY}" stroke="${INVOICE_STRUCK_COLOR}" stroke-width="1.25"/></svg>`;
}

function buildStruckSarIconMarkup(iconSrc) {
  if (iconSrc) {
    const safeSrc = String(iconSrc).replace(/"/g, "&quot;");
    return `<image href="${safeSrc}" x="0" y="1" width="${STRUCK_SAR_ICON_WIDTH}" height="${STRUCK_SAR_ICON_HEIGHT}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const scale = STRUCK_SAR_ICON_HEIGHT / STRUCK_SAR_VIEWBOX_H;
  const tx = -STRUCK_SAR_VIEWBOX_X * scale;
  return `<g transform="translate(${tx}, 1) scale(${scale})" fill="${INVOICE_STRUCK_COLOR}"><path d="${SAR_ICON_PATH_MAIN}"/><path d="${SAR_ICON_PATH_TAIL}"/></g>`;
}

function buildStruckSarCurrencyHtml(amountText, iconSrc = "") {
  const text = escapeSvgText(amountText);
  const textWidth = measureStruckLabelWidth(amountText);
  const textX = STRUCK_SAR_ICON_WIDTH + STRUCK_SAR_ICON_GAP;
  const lineEnd = textX + textWidth + 2;
  const width = textX + textWidth + 6;
  const lineY = 8;
  const iconMarkup = buildStruckSarIconMarkup(iconSrc);

  return `<svg class="inv-struck-svg inv-struck-sar-svg" xmlns="http://www.w3.org/2000/svg" width="${width}" height="15" viewBox="0 0 ${width} 15" overflow="visible" style="display:inline-block;vertical-align:bottom;overflow:visible" aria-hidden="true" direction="ltr">${iconMarkup}<text x="${textX}" y="12" direction="ltr" unicode-bidi="embed" font-size="13" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" fill="${INVOICE_STRUCK_COLOR}">${text}</text><line x1="0" y1="${lineY}" x2="${lineEnd}" y2="${lineY}" stroke="${INVOICE_STRUCK_COLOR}" stroke-width="1.25"/></svg>`;
}

function buildInvoiceCurrencyGroup({ amountText, isNegative, language, symbolHtml }) {
  const after = isCurrencyAfterAmount(language);

  const amount = `<span class="inv-amount-text" style="${INVOICE_AMOUNT_STYLE}" dir="ltr">${amountText}</span>`;
  const minus =
    isNegative && language === "en"
      ? `<span class="inv-minus" style="${INVOICE_MINUS_STYLE}" dir="ltr">-</span>`
      : "";
  const dir = after ? "rtl" : "ltr";
  const content = after ? `${amount}${symbolHtml}` : `${minus}${symbolHtml}${amount}`;

  return `<span class="inv-currency-wrap" style="${INVOICE_CURRENCY_GROUP_STYLE}" dir="${dir}">${content}</span>`;
}

export function formatCurrencyHtml(value, currency = "SAR", language = "en", options = {}) {
  const { iconSrc = "", struck = false } = options;
  const amountText = formatInvoiceAmountText(value, language);
  if (amountText == null) return "-";

  const rawAmount = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  const isNegative = !Number.isNaN(rawAmount) && rawAmount < 0;

  const code = String(currency || "SAR").toUpperCase();

  if (code === "SAR") {
    if (struck) {
      return buildStruckSarCurrencyHtml(amountText, iconSrc);
    }

    const iconMarkup = iconSrc
      ? `<img loading="lazy" decoding="async" src="${String(iconSrc).replace(/"/g, "&quot;")}" alt="" class="inv-sar-icon" style="${INVOICE_SAR_ICON_STYLE}" />`
      : sarInlineIconHtml(null, 13);

    return buildInvoiceCurrencyGroup({
      amountText,
      isNegative,
      language,
      symbolHtml: iconMarkup,
    });
  }

  if (code === "GBP") {
    if (struck) {
      // Match invoice discount rows: symbol before amount (e.g. "£ 40" not "40 £").
      return buildStruckPriceHtml(`£ ${amountText}`);
    }

    const symbol = `<span class="inv-gbp-symbol" style="${INVOICE_GBP_SYMBOL_STYLE}">£</span>`;
    return buildInvoiceCurrencyGroup({
      amountText,
      isNegative,
      language,
      symbolHtml: symbol,
    });
  }

  if (struck) {
    const text = formatCurrencyText(value, currency, language);
    return buildStruckPriceHtml(text);
  }

  return formatCurrencyText(value, currency, language);
}

const GREEN_ICON_FILTER =
  "brightness(0) saturate(100%) invert(48%) sepia(79%) saturate(1352%) hue-rotate(122deg) brightness(95%) contrast(90%)";

const BLUE_ICON_FILTER =
  "brightness(0) saturate(100%) invert(27%) sepia(89%) saturate(1500%) hue-rotate(196deg) brightness(93%) contrast(101%)";

const RED_ICON_FILTER =
  "brightness(0) saturate(100%) invert(36%) sepia(74%) saturate(2476%) hue-rotate(336deg) brightness(96%) contrast(95%)";

const ICON_ACCENT_FILTERS = {
  green: GREEN_ICON_FILTER,
  blue: BLUE_ICON_FILTER,
  red: RED_ICON_FILTER,
};

export function renderCurrencySymbol({
  display,
  currency,
  iconClassName,
  variant,
  muted,
  accentGreen = false,
  iconAccent = null,
}) {
  const resolvedAccent = iconAccent || (accentGreen ? "green" : null);

  if (display.type === "icon") {
    const useDarkIcon = variant === "dark" || muted || Boolean(resolvedAccent);
    const icon = useDarkIcon ? display.dark : display.light;
    const accentFilter = resolvedAccent ? ICON_ACCENT_FILTERS[resolvedAccent] : undefined;

    return (
      <img loading="lazy" decoding="async"
        src={icon}
        alt={currency}
        className={`${iconClassName}${!useDarkIcon && variant === "light" ? " invert" : ""}${muted && !resolvedAccent ? " opacity-60" : ""}`}
        style={accentFilter ? { filter: accentFilter } : undefined}
      />
    );
  }

  if (display.symbol) {
    return <span>{display.symbol}</span>;
  }

  return null;
}

export function CurrencyIcon({
  currency,
  activeCurrency,
  className = "h-[18px] w-[18px]",
  variant = "light",
  inverted = false,
  accent = null,
}) {
  const display = getCurrencyDisplay(currency, activeCurrency);

  if (display.type === "icon") {
    const icon = variant === "dark" ? display.dark : display.light;
    const accentFilter = accent ? ICON_ACCENT_FILTERS[accent] : undefined;

    return (
      <img
        src={icon}
        alt={currency}
        className={`${className}${inverted ? " brightness-0 invert" : ""}`}
        style={accentFilter ? { filter: accentFilter } : undefined}
        loading="lazy" decoding="async"
      />
    );
  }

  return (
    <span className={`inline-flex items-center justify-center font-semibold ${className}`}>
      {display.symbol || currency}
    </span>
  );
}

export function mapNavCurrencies(apiCurrencies, localeCurrencies, language) {
  if (!apiCurrencies?.length) {
    return localeCurrencies;
  }

  const isArabic = language === "ar";

  return apiCurrencies.map((item) => {
    const localeItem = localeCurrencies.find((entry) => entry.code === item.code);

    return {
      code: item.code,
      label: isArabic
        ? item.ar_name || localeItem?.label || item.name || item.code
        : item.name || localeItem?.label || item.code,
      iconLight: item.icon_light || localeItem?.iconLight || localeItem?.icon,
      iconDark: item.icon_dark || localeItem?.iconDark || localeItem?.icon,
      icon: item.icon_light || localeItem?.icon,
      symbol: item.symbol || localeItem?.symbol,
    };
  });
}
