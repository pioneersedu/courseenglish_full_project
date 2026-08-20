"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef } from "react";

import { AUTH_COUNTRIES, matchPhoneCountry } from "@/lib/auth-countries";

/**
 * Digits-only local phone. Strips pasted dial codes / spaces
 * (e.g. "+966 55 002 7268" → "550027268") and trunk 0.
 */
function normalizeLocalPhoneDigits(raw, selectedCountry) {
  const value = String(raw ?? "");
  if (!value || value.includes("@")) return { local: value, country: null };

  const allDigits = value.replace(/\D/g, "");
  const dialDigits = String(selectedCountry?.dial || "").replace(/\D/g, "");
  const looksInternational =
    value.includes("+") ||
    /^\s*00/.test(value) ||
    /[\s\-().]/.test(value) ||
    allDigits.length >= 11 ||
    (dialDigits && allDigits.startsWith(dialDigits) && allDigits.length > dialDigits.length + 6);

  if (looksInternational) {
    const matched = matchPhoneCountry(value);
    const pastedKnownDial =
      value.includes("+") ||
      /^\s*00/.test(value) ||
      AUTH_COUNTRIES.some((c) => {
        const d = c.dial.replace(/\D/g, "");
        return d && allDigits.startsWith(d) && allDigits.length >= d.length + 7;
      });

    if (pastedKnownDial) {
      return {
        local: matched.local.replace(/\D/g, "").replace(/^0+(?=\d)/, ""),
        country: matched.country,
      };
    }

    // Spaced local paste like "55 002 7268"
    if (/[\s\-().]/.test(value) && !value.includes("+")) {
      return { local: allDigits.replace(/^0+(?=\d)/, ""), country: null };
    }
  }

  return {
    local: allDigits.replace(/^0+(?=\d)/, ""),
    country: null,
  };
}

function stripLeadingTrunkZero(raw) {
  const value = String(raw ?? "");
  if (!value || value.includes("@") || value.startsWith("+")) return value;
  return value.replace(/^0+(?=\d)/, "");
}

export default function CountryPhoneInput({
  country,
  onCountryChange,
  countryOpen,
  onCountryOpenChange,
  value,
  onChange,
  placeholder,
  isRtl,
  variant = "auth",
  inputType = "tel",
  name = "phone",
  digitsOnly = true,
}) {
  const dropdownRef = useRef(null);
  const isBooking = variant === "booking";
  const forceDigits = digitsOnly && inputType !== "email";

  const emitValue = (event, next) => {
    if (next === event.target.value) {
      onChange?.(event);
      return;
    }
    const synthetic = {
      ...event,
      target: { ...event.target, value: next, name: event.target.name },
      currentTarget: {
        ...event.currentTarget,
        value: next,
        name: event.currentTarget?.name ?? event.target.name,
      },
    };
    onChange?.(synthetic);
  };

  const handleChange = (event) => {
    const raw = event.target.value;
    if (forceDigits) {
      const { local, country: detected } = normalizeLocalPhoneDigits(raw, country);
      if (detected && detected.code !== country?.code) {
        onCountryChange?.(detected);
      }
      emitValue(event, local);
      return;
    }
    if (inputType === "email") {
      onChange?.(event);
      return;
    }
    emitValue(event, stripLeadingTrunkZero(raw));
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onCountryOpenChange(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onCountryOpenChange]);

  const overflowClass = countryOpen ? "overflow-visible" : "overflow-hidden";

  const shellClass = isBooking
    ? `country-phone-input group relative flex h-12 w-full items-center rounded-xl border border-gray-200 bg-white transition-all focus-within:border-[#0057B7] ${overflowClass} ${countryOpen ? "z-40" : ""}`
    : variant === "mobile"
      ? `country-phone-input group relative flex w-full items-stretch rounded-2xl border border-[#E5EAF0] bg-white transition-all focus-within:border-[#0070CD] focus-within:ring-2 focus-within:ring-[#0070CD]/15 ${overflowClass} ${countryOpen ? "z-40" : ""}`
      : `country-phone-input group relative flex w-full items-center rounded-2xl border border-slate-200 bg-white shadow-sm transition-all focus-within:border-[#135FAE] focus-within:ring-4 focus-within:ring-blue-500/10 ${overflowClass} ${countryOpen ? "z-40" : ""} ${isRtl ? "flex-row-reverse" : ""}`;

  const buttonClass = isBooking
    ? "flex h-full items-center gap-2 border-r border-gray-200 bg-gray-50 px-3 transition-colors hover:bg-gray-100"
    : variant === "mobile"
      ? `flex h-full shrink-0 items-center gap-1.5 bg-transparent px-3 py-3.5 transition-colors hover:bg-[#F8FAFC] ${isRtl ? "border-l border-[#E5EAF0]" : "border-r border-[#E5EAF0]"}`
      : `flex h-full items-center gap-2 bg-slate-50/50 px-4 transition-colors hover:bg-slate-50 ${isRtl ? "border-l border-slate-100" : "border-r border-slate-100"}`;

  const inputClass = isBooking
    ? "min-w-0 flex-1 bg-transparent px-4 text-left text-sm text-slate-900 outline-none placeholder:font-normal placeholder:text-gray-300"
    : variant === "mobile"
      ? "min-w-0 flex-1 bg-transparent px-3 py-3.5 text-right text-sm text-[#102233] outline-none placeholder:text-[#94A3B8]"
      : `min-w-0 flex-1 bg-transparent px-4 py-4 text-base font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-300 ${isRtl ? "text-right" : "text-left"}`;

  const displayValue = forceDigits
    ? normalizeLocalPhoneDigits(value, country).local
    : inputType === "email"
      ? value
      : stripLeadingTrunkZero(value);

  const inputEl = (
    <input
      type={inputType}
      name={name}
      inputMode={forceDigits ? "numeric" : undefined}
      pattern={forceDigits ? "[0-9]*" : undefined}
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      className={inputClass}
      dir="ltr"
      autoComplete={forceDigits ? "tel-national" : "username"}
    />
  );

  const countryEl = (
    <div className="relative h-full shrink-0 border-slate-100" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => onCountryOpenChange(!countryOpen)}
        className={buttonClass}
      >
        <img loading="lazy" decoding="async"
          src={`/assets/flags/${country.code}.svg`}
          alt={country.name}
          className={`object-cover shadow-sm ${isBooking ? "h-5 w-7 rounded-sm" : "h-5 w-7"}`}
        />
        <span className="text-sm font-medium text-slate-700" dir="ltr">
          {country.dial}
        </span>
        <svg
          className={`h-3 w-3 text-slate-400 transition-transform ${countryOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {countryOpen && (
        <div
          className={`absolute top-full z-[200] mt-2 max-h-60 w-64 overflow-y-auto rounded-xl border border-slate-100 bg-white py-1 shadow-xl ${isRtl ? "right-0" : "left-0"}`}
        >
          {AUTH_COUNTRIES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                onCountryChange(item);
                onCountryOpenChange(false);
              }}
              className={`flex w-full items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 ${isRtl ? "text-right" : "text-left"}`}
            >
              <img loading="lazy" decoding="async" src={`/assets/flags/${item.code}.svg`} alt={item.name} className="h-5 w-7 object-cover shadow-sm" />
              <span className="flex-1 text-sm font-normal text-slate-700">{item.name}</span>
              <span className="text-xs font-medium text-slate-600" dir="ltr">
                {item.dial}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  if (isBooking) {
    return (
      <div className={shellClass} dir="ltr">
        {countryEl}
        {inputEl}
      </div>
    );
  }

  if (variant === "mobile") {
    return (
      <div className={shellClass} dir={isRtl ? "rtl" : "ltr"}>
        {countryEl}
        {inputEl}
      </div>
    );
  }

  return (
    <div className={shellClass}>
      {countryEl}
      {inputEl}
    </div>
  );
}
