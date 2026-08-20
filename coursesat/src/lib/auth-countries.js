export const AUTH_COUNTRIES = [
  { code: "sa", name: "Saudi Arabia", dial: "+966" },
  { code: "ae", name: "United Arab Emirates", dial: "+971" },
  { code: "kw", name: "Kuwait", dial: "+965" },
  { code: "qa", name: "Qatar", dial: "+974" },
  { code: "om", name: "Oman", dial: "+968" },
  { code: "bh", name: "Bahrain", dial: "+973" },
  { code: "eg", name: "Egypt", dial: "+20" },
  { code: "gb", name: "United Kingdom", dial: "+44" },
  { code: "us", name: "United States", dial: "+1" },
  { code: "bd", name: "Bangladesh", dial: "+880" },
];

/** Compact phone text to +digits or digits (drops spaces, dashes, parentheses). */
export function compactPhoneInput(raw) {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (value.startsWith("00")) {
    return `+${value.slice(2).replace(/\D/g, "")}`;
  }
  if (value.includes("+") || value.startsWith("+")) {
    return `+${value.replace(/\D/g, "")}`;
  }
  return value.replace(/\D/g, "");
}

/** Build E.164-style phone from local digits + selected dial code. */
export function buildFullPhone(phone, country) {
  const trimmed = String(phone || "").trim();
  if (!trimmed) return "";
  const compact = compactPhoneInput(trimmed);
  if (compact.startsWith("+")) return compact;
  const local = compact.replace(/^0+(?=\d)/, "");
  const dial = country?.dial || AUTH_COUNTRIES[0].dial;
  return `${dial}${local}`;
}

/**
 * Split a stored / pasted phone into AUTH_COUNTRIES entry + local number.
 * Accepts values like "+966 55 002 7268" or "966550027268".
 */
export function matchPhoneCountry(fullPhone) {
  const raw = String(fullPhone || "").trim();
  if (!raw) {
    return { country: AUTH_COUNTRIES[0], local: "" };
  }

  const compact = compactPhoneInput(raw);
  if (!compact.startsWith("+")) {
    // Digits may still include a country dial (e.g. 966550027268)
    const sorted = [...AUTH_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
    for (const c of sorted) {
      const dialDigits = c.dial.replace(/\D/g, "");
      if (
        dialDigits &&
        compact.startsWith(dialDigits) &&
        compact.length >= dialDigits.length + 7
      ) {
        return {
          country: c,
          local: compact.slice(dialDigits.length).replace(/^0+(?=\d)/, ""),
        };
      }
    }
    return { country: AUTH_COUNTRIES[0], local: compact.replace(/^0+(?=\d)/, "") };
  }

  const sorted = [...AUTH_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
  const match = sorted.find((c) => compact.startsWith(c.dial));
  if (!match) {
    return { country: AUTH_COUNTRIES[0], local: compact.replace(/^\+/, "") };
  }
  return {
    country: match,
    local: compact.slice(match.dial.length).replace(/^0+(?=\d)/, ""),
  };
}

