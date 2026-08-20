"use client";

import Link from "next/link";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import {
  MobileAuthErrorBox,
  mobileAuthButtonClass,
  mobileAuthInputClass,
} from "@/components/auth/mobile/mobile-auth-ui";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import { PasswordToggleButton } from "@/components/shared/auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { useSignupForm } from "@/hooks/use-signup-form";

export default function MobileSignupPage() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.signup.${key}`, fallback);

  const {
    form,
    country,
    setCountry,
    countryOpen,
    setCountryOpen,
    loading,
    error,
    showPassword,
    setShowPassword,
    onChange,
    handleSubmit,
  } = useSignupForm(loc);

  const labelClass = "mb-1.5 block text-[13px] font-medium text-[#102233]";

  return (
    <MobileAuthShell backHref="/login">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-4 text-start">
          <h1 className="mb-2 text-[24px] font-bold text-[#102233]">{loc("title", "Create Your Account")}</h1>
          <p className="text-[14px] leading-relaxed text-[#64748B]">{loc("subtitle")}</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className={labelClass}>{loc("full_name", "Full Name")}</label>
            <input
              type="text"
              name="name"
              placeholder={loc("placeholder_name", "Enter full name")}
              value={form.name}
              onChange={onChange("name")}
              className={mobileAuthInputClass}
            />
          </div>

          <div>
            <label className={labelClass}>{loc("mobile", "Mobile Number")}</label>
            <CountryPhoneInput
              country={country}
              onCountryChange={setCountry}
              countryOpen={countryOpen}
              onCountryOpenChange={setCountryOpen}
              value={form.phone}
              onChange={onChange("phone")}
              placeholder={loc("placeholder_phone", "5xxxxxxxx")}
              isRtl={isRtl}
              variant="mobile"
            />
          </div>

          <div>
            <label className={labelClass}>{loc("password", "Password")}</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder={loc("placeholder_password", "••••••••••••")}
                value={form.password}
                onChange={onChange("password")}
                className={`${mobileAuthInputClass} ${isRtl ? "pl-12" : "pr-12"}`}
              />
              <PasswordToggleButton
                show={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                isRtl={isRtl}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <div className="relative mt-0.5 flex shrink-0 items-center">
              <input
                type="checkbox"
                checked={form.agreed}
                onChange={onChange("agreed")}
                className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-[#CBD5E1] checked:border-[#0070CD] checked:bg-[#0070CD]"
              />
              <svg
                className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100"
                viewBox="0 0 14 14"
                fill="none"
              >
                <path d="M3 7L5.5 9.5L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="text-[13px] leading-relaxed text-[#64748B]">
              {loc("agree_prefix", "I agree to")}{" "}
              <Link href="/terms-and-conditions" className="font-medium text-[#0070CD]">
                {loc("terms", "Terms & Conditions")}
              </Link>{" "}
              {loc("and", "and")}{" "}
              <Link href="/privacy-policy" className="font-medium text-[#0070CD]">
                {loc("privacy", "Privacy Policy")}
              </Link>{" "}
              {loc("suffix", "of Course English")}
            </span>
          </label>

          <MobileAuthErrorBox message={error} />

          <button type="submit" disabled={loading} className={mobileAuthButtonClass}>
            {loading ? loc("creating", "Creating Account...") : loc("create_button", "Create New Account")}
          </button>
        </form>

        <p className="mt-3 text-center text-[14px] text-[#64748B]">
          {loc("already_have_account", "Already have an account?")}{" "}
          <Link href="/login/sign-in" className="font-semibold text-[#0070CD]">
            {loc("login", "Log In")}
          </Link>
        </p>
      </div>
    </MobileAuthShell>
  );
}
