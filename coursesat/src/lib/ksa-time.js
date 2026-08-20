/** Saudi Arabia (KSA) timezone — use for all app date/time display and day math. */
export const KSA_TIMEZONE = "Asia/Riyadh";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parse API date / datetime into an absolute Instant.
 * Date-only strings (Y-m-d) are treated as that calendar day in KSA (noon).
 */
export function parseAppDate(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const raw = String(value).trim();
  if (!raw) return null;

  const dateOnly = raw.match(DATE_ONLY);
  if (dateOnly) {
    // Noon KSA avoids UTC midnight day-shift when formatting.
    return new Date(`${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}T12:00:00+03:00`);
  }

  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** YYYY-MM-DD in KSA for an absolute instant. */
export function formatKsaYmd(value) {
  const d = parseAppDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KSA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Today's date in KSA as YYYY-MM-DD. */
export function ksaTodayYmd() {
  return formatKsaYmd(new Date());
}

/**
 * Format a calendar date for UI (en-GB style) in KSA.
 * @param {string} [locale] en | ar
 */
export function formatKsaDate(value, locale = "en") {
  const d = parseAppDate(value);
  if (!d) return value ? String(value) : "—";
  const isAr = locale === "ar" || String(locale).startsWith("ar");
  return d.toLocaleDateString(isAr ? "ar-SA-u-nu-latn" : "en-GB", {
    timeZone: KSA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format date+time for UI in KSA.
 * @param {string} [locale] en | ar
 */
export function formatKsaDateTime(value, locale = "en") {
  const d = parseAppDate(value);
  if (!d) return value ? String(value) : "—";
  const isAr = locale === "ar" || String(locale).startsWith("ar");
  return d.toLocaleString(isAr ? "ar-SA-u-nu-latn" : "en-GB", {
    timeZone: KSA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** Diff in whole calendar days from KSA today to the given date (date may be past/future). */
export function ksaDiffCalendarDaysFromToday(value) {
  const ymd = formatKsaYmd(value);
  if (!ymd) return null;
  const today = ksaTodayYmd();
  const a = new Date(`${today}T12:00:00+03:00`);
  const b = new Date(`${ymd}T12:00:00+03:00`);
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

/** Shared Intl options for callers that format dates themselves. */
export function ksaDateLocaleOptions(extra = {}) {
  return { timeZone: KSA_TIMEZONE, ...extra };
}

/**
 * Convert ISO/date to `datetime-local` value in KSA wall clock (YYYY-MM-DDTHH:mm).
 * Use for inputs so counselors always edit Saudi time regardless of browser TZ.
 */
export function toKsaDatetimeLocalValue(value) {
  const d = parseAppDate(value);
  if (!d) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KSA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/**
 * Parse a `datetime-local` string as KSA (UTC+3, no DST) → ISO UTC string.
 */
export function ksaDatetimeLocalToIso(localValue) {
  const raw = String(localValue || "").trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || "00"}+03:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
