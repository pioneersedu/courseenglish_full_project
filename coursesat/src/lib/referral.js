const STORAGE_KEY = "coursesat_referral";
const COOKIE_NAME = "coursesat_ref";
const COOKIE_MAX_AGE_DAYS = 30;

/** Booking references (e.g. LCB-20260619-000001) must not be treated as referral codes. */
export function isBookingReference(value) {
  const normalized = String(value || "").trim().toUpperCase();
  if (!normalized) return false;
  return /^LCB-/.test(normalized) || /^[A-Z]{2,}-\d{8}-/.test(normalized);
}

function readStorageEntry(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.code) return null;
    if (parsed.expires_at && Date.now() > Number(parsed.expires_at)) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStorageEntry(storage, entry) {
  storage.setItem(STORAGE_KEY, JSON.stringify(entry));
}

function getReferralCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`));
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]).trim().toUpperCase();
  } catch {
    return null;
  }
}

function setReferralCookie(code, days = COOKIE_MAX_AGE_DAYS) {
  if (typeof document === "undefined" || !code) return;
  const maxAge = Math.max(1, Number(days) || COOKIE_MAX_AGE_DAYS) * 24 * 60 * 60;
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(String(code).toUpperCase())}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function clearReferralCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

/** Read referral from session → localStorage → cookie (session wins for active tab). */
export function getStoredReferral() {
  if (typeof window === "undefined") return null;

  const sessionEntry = readStorageEntry(sessionStorage);
  if (sessionEntry?.code) return sessionEntry;

  const localEntry = readStorageEntry(localStorage);
  if (localEntry?.code) {
    writeStorageEntry(sessionStorage, localEntry);
    return localEntry;
  }

  const cookieCode = getReferralCookie();
  if (cookieCode && !isBookingReference(cookieCode)) {
    return { code: cookieCode };
  }

  return null;
}

/** Immediate persist when ?ref= lands — before async API resolve. */
export function persistReferralCodeSync(code, partial = {}) {
  if (typeof window === "undefined" || !code || isBookingReference(code)) return;

  const normalized = String(code).trim().toUpperCase();
  const entry = {
    code: normalized,
    ...partial,
    expires_at: partial.expires_at || Date.now() + COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
  };

  writeStorageEntry(sessionStorage, entry);
  writeStorageEntry(localStorage, entry);
  setReferralCookie(normalized);
}

export function storeReferral(payload) {
  if (typeof window === "undefined" || !payload?.code) return;
  const ttlDays = Number(payload.cookie_ttl_days) || COOKIE_MAX_AGE_DAYS;
  const entry = {
    code: payload.code || payload.referral_code,
    referrer_type: payload.referrer_type,
    referrer_name: payload.referrer_name,
    discount_percent: payload.discount_percent,
    expires_at: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
  writeStorageEntry(sessionStorage, entry);
  writeStorageEntry(localStorage, entry);
  setReferralCookie(entry.code, ttlDays);
}

export function getReferralCodeForRequest() {
  return getStoredReferral()?.code || null;
}

/** Active referral code from URL first, then session/local/cookie storage. */
export function getActiveReferralCode() {
  if (typeof window === "undefined") return null;

  const url = new URL(window.location.href);
  const fromUrl = url.searchParams.get("ref") || url.searchParams.get("referral");
  if (fromUrl && !isBookingReference(fromUrl)) {
    return String(fromUrl).trim().toUpperCase();
  }

  return getStoredReferral()?.code || null;
}

/** Append ?ref= to an internal path if a referral code is stored. */
export function withReferralHref(url) {
  if (!url || typeof window === "undefined") return url;

  const code = getActiveReferralCode();
  if (!code) return url;

  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.origin !== window.location.origin) return url;
    if (parsed.searchParams.get("ref") === code) return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    parsed.searchParams.set("ref", code);
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return url;
  }
}

/** Keep referral code visible in the browser URL while browsing. */
export function syncReferralInBrowserUrl(code) {
  if (typeof window === "undefined") return;

  const referralCode = (code || getActiveReferralCode())?.trim();
  if (!referralCode || isBookingReference(referralCode)) return;

  const pathname = window.location.pathname || "";
  if (pathname.startsWith("/booking/confirmation")) return;

  const url = new URL(window.location.href);
  const current = url.searchParams.get("ref");
  if (current && isBookingReference(current)) return;

  const normalized = referralCode.toUpperCase();
  if (current === normalized) return;

  url.searchParams.set("ref", normalized);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

export function appendReferralQuery(params, code) {
  const referralCode = (code || getActiveReferralCode())?.trim();
  if (referralCode && !isBookingReference(referralCode)) {
    params.set("ref", referralCode.toUpperCase());
  }
  return params;
}

export async function resolveReferralCode(code) {
  const trimmed = String(code || "").trim();
  if (!trimmed) {
    throw new Error("Referral code is required.");
  }

  const response = await fetch(
    `/api/courseenglish/referrals/resolve?code=${encodeURIComponent(trimmed)}`,
    { headers: { Accept: "application/json" } },
  );
  const json = await response.json().catch(() => ({}));

  if (!response.ok || json?.success === false) {
    throw new Error(json?.message || "Invalid referral code.");
  }

  return json.data;
}

export async function applyReferralCode(code) {
  const data = await resolveReferralCode(code);
  storeReferral({
    code: data.referral_code,
    referrer_type: data.referrer_type,
    referrer_name: data.referrer_name,
    discount_percent: data.discount_percent,
    cookie_ttl_days: COOKIE_MAX_AGE_DAYS,
  });
  syncReferralInBrowserUrl(data.referral_code || code);
  return data;
}

export function clearStoredReferral() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_KEY);
  clearReferralCookie();
}

export async function captureReferralFromUrl(searchParams) {
  const ref = searchParams?.get?.("ref") || searchParams?.get?.("referral");
  if (!ref || typeof window === "undefined" || isBookingReference(ref)) return null;

  persistReferralCodeSync(ref);
  syncReferralInBrowserUrl(ref);

  try {
    const response = await fetch(`/api/courseenglish/referrals/track-click`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ code: ref, landing_path: window.location.pathname }),
    });
    if (!response.ok) return getStoredReferral();
    const json = await response.json();
    const data = json?.data;
    if (data) {
      storeReferral({
        code: data.referral_code || ref,
        cookie_ttl_days: data.cookie_ttl_days,
        referrer_type: data.referrer_type,
        referrer_name: data.referrer_name,
        discount_percent: data.discount_percent,
      });
      syncReferralInBrowserUrl(data.referral_code || ref);
    }
    return data || getStoredReferral();
  } catch {
    return getStoredReferral();
  }
}
