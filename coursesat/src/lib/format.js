import { formatCurrencyText, formatCurrencyHtml } from "@/lib/format-currency";
import { formatKsaYmd } from "@/lib/ksa-time";

export function formatCurrency(value, currency = "SAR", language = "en") {
  return formatCurrencyText(value, currency, language);
}

export { formatCurrencyHtml };

export function formatDate(value) {
  if (!value) return "-";
  const formatted = formatKsaYmd(value);
  return formatted || String(value);
}

export function formatHoursValue(value) {
  if (value === null || value === undefined || value === "") return null;

  const normalized = String(value).replace(/,/g, "").trim();
  const amount = Number(normalized);
  if (Number.isNaN(amount)) return normalized;

  // 15.00 → "15", 16.70 → "16.7"
  return String(Number(parseFloat(amount.toFixed(10))));
}

/** Format currency amounts for display (max 2 decimal places). */
export function formatMoneyAmount(value, decimals = 2) {
  if (value === null || value === undefined || value === "") return "—";

  const amount = typeof value === "number" ? value : Number(String(value).replace(/,/g, "").trim());
  if (Number.isNaN(amount)) return String(value);

  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}
