"use client";

import Link from "next/link";

import {
  AuthErrorBox,
  PasswordToggleButton,
  authButtonClass,
  authInputClass,
} from "@/components/shared/auth-ui";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import { useLocale } from "@/components/providers/locale-provider";
import { useSignupForm } from "@/hooks/use-signup-form";

export default function SignupForm() {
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

  return (
    <>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
          <label className="text-sm font-medium text-slate-900">{loc("full_name", "Full Name")}</label>
          <input
            type="text"
            name="name"
            placeholder={loc("placeholder_name", "Enter full name")}
            value={form.name}
            onChange={onChange("name")}
            className={authInputClass}
          />
        </div>

        <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
          <label className="text-sm font-medium text-slate-900">{loc("mobile", "Mobile Number")}</label>
          <CountryPhoneInput
            country={country}
            onCountryChange={setCountry}
            countryOpen={countryOpen}
            onCountryOpenChange={setCountryOpen}
            value={form.phone}
            onChange={onChange("phone")}
            placeholder={loc("placeholder_phone", "5xxxxxxxx")}
            isRtl={isRtl}
          />
        </div>

        <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
          <label className="text-sm font-medium text-slate-900">{loc("password", "Password")}</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder={loc("placeholder_password", "••••••••••••")}
              value={form.password}
              onChange={onChange("password")}
              className={`${authInputClass} ${isRtl ? "pl-12" : "pr-12"}`}
            />
            <PasswordToggleButton
              show={showPassword}
              onToggle={() => setShowPassword(!showPassword)}
              isRtl={isRtl}
            />
          </div>
        </div>

        <label className="group flex w-full cursor-pointer items-start gap-3">
          <div className="relative flex items-center">
            <input
              type="checkbox"
              checked={form.agreed}
              onChange={onChange("agreed")}
              className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-slate-300 transition-all checked:border-[#135FAE] checked:bg-[#135FAE]"
            />
            <svg
              className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              viewBox="0 0 14 14"
              fill="none"
            >
              <path d="M3 7L5.5 9.5L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-sm font-normal text-slate-600 transition-colors group-hover:text-slate-900">
            {loc("agree_prefix", "I agree to")}{" "}
            <Link href="/terms-and-conditions" className="font-medium text-[#135FAE] hover:underline">
              {loc("terms", "Terms & Conditions")}
            </Link>{" "}
            {loc("and", "and")}{" "}
            <Link href="/privacy-policy" className="font-medium text-[#135FAE] hover:underline">
              {loc("privacy", "Privacy Policy")}
            </Link>{" "}
            {loc("suffix", "of Course English")}
          </span>
        </label>

        <AuthErrorBox message={error} />

        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? loc("creating", "Creating Account...") : loc("create_button", "Create New Account")}
        </button>
      </form>

      <div className="mt-3 text-center text-sm font-medium text-slate-600">
        {loc("already_have_account", "Already have an account?")}{" "}
        <Link href="/login" className="text-[#135FAE] hover:underline">
          {loc("login", "Log In")}
        </Link>
      </div>
    </>
  );
}
