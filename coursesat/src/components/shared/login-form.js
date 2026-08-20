"use client";

import Link from "next/link";
import { Suspense } from "react";

import {
  AuthErrorBox,
  PasswordToggleButton,
  authButtonClass,
  authInputClass,
} from "@/components/shared/auth-ui";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import { useLocale } from "@/components/providers/locale-provider";
import { useLoginForm } from "@/hooks/use-login-form";

function DesktopLoginFormInner() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.login.${key}`, fallback);

  const {
    mode,
    step,
    country,
    setCountry,
    countryOpen,
    setCountryOpen,
    phone,
    setPhone,
    otp,
    setOtp,
    identifier,
    setIdentifier,
    identifierIsEmail,
    password,
    setPassword,
    rememberMe,
    setRememberMe,
    loading,
    error,
    showPassword,
    setShowPassword,
    fullPhone,
    debugOtp,
    handleSendCode,
    handleVerify,
    handleResend,
    handlePasswordLogin,
    switchToOtp,
    switchToPassword,
    setError,
    setStep,
  } = useLoginForm(loc, { defaultMode: "password" });

  const tabClass = (active) =>
    `flex-1 rounded-xl py-3.5 text-sm font-medium transition-all duration-300 ${
      active
        ? "bg-white text-[#135FAE] shadow-sm ring-1 ring-black/5"
        : "text-slate-500 hover:bg-slate-200/50 hover:text-slate-700"
    }`;

  return (
    <>
      <div className="relative mb-4 flex rounded-2xl bg-slate-100/80 p-1.5">
        <button type="button" onClick={switchToPassword} className={tabClass(mode === "password")}>
          {loc("tab_password", "Password")}
        </button>
        <button type="button" onClick={switchToOtp} className={tabClass(mode === "otp")}>
          {loc("tab_otp", "OTP")}
        </button>
      </div>

      {mode === "password" ? (
        <>
        <form className="space-y-5" onSubmit={handlePasswordLogin}>
          <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
            <label className="text-sm font-medium text-slate-900">
              {loc("label_identifier", "Phone")}
            </label>
            {identifierIsEmail ? (
              <input
                type="email"
                name="identifier"
                autoComplete="username"
                placeholder={loc("placeholder_identifier_email", "name@example.com")}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                className={authInputClass}
              />
            ) : (
              <CountryPhoneInput
                country={country}
                onCountryChange={setCountry}
                countryOpen={countryOpen}
                onCountryOpenChange={setCountryOpen}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder={loc("placeholder_identifier_phone", "5xxxxxxxx")}
                isRtl={isRtl}
                inputType="text"
                name="identifier"
              />
            )}
          </div>

          <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
            <label className="text-sm font-medium text-slate-900">{loc("label_password", "Password")}</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder={loc("placeholder_password", "••••••••••••")}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${authInputClass} ${isRtl ? "pl-12" : "pr-12"}`}
              />
              <PasswordToggleButton
                show={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                isRtl={isRtl}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex cursor-pointer select-none items-center gap-2 font-normal text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-5 w-5 rounded border-gray-300 text-[#135FAE] focus:ring-[#135FAE]"
              />
              <span>{loc("remember_me", "Remember Me")}</span>
            </label>
            <Link href="/forget" className="font-medium text-[#135FAE] hover:underline">
              {loc("forgot_password", "Forgot Password?")}
            </Link>
          </div>

          <AuthErrorBox message={error} />

          <button type="submit" disabled={loading} className={authButtonClass}>
            {loading ? loc("logging_in", "Logging in...") : loc("login_button", "Log In")}
          </button>
        </form>

          <div className="mt-3 text-center text-sm font-medium text-slate-600">
            {loc("no_account", "Don't have an account?")}{" "}
            <Link href="/signup" className="text-[#135FAE] hover:underline">
              {loc("create_account", "Create New Account")}
            </Link>
          </div>
        </>
      ) : step === "phone" ? (
        <>
        <form className="space-y-5" onSubmit={handleSendCode}>
          <div className={`space-y-2 ${isRtl ? "text-right" : "text-left"}`}>
            <label className="text-sm font-medium text-slate-900">{loc("label_phone", "Mobile Number")}</label>
            <CountryPhoneInput
              country={country}
              onCountryChange={setCountry}
              countryOpen={countryOpen}
              onCountryOpenChange={setCountryOpen}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={loc("placeholder_phone", "5xxxxxxxx")}
              isRtl={isRtl}
            />
          </div>

          <AuthErrorBox message={error} />

          <button type="submit" disabled={loading} className={authButtonClass}>
            {loading ? loc("sending", "Sending...") : loc("send_otp_button", "Send WhatsApp code")}
          </button>
        </form>

          <div className="mt-3 text-center text-sm font-medium text-slate-600">
            {loc("no_account", "Don't have an account?")}{" "}
            <Link href="/signup" className="text-[#135FAE] hover:underline">
              {loc("create_account", "Create New Account")}
            </Link>
          </div>
        </>
      ) : (
        <form className="mt-4 space-y-5" onSubmit={handleVerify}>
          <div className="mb-6 space-y-2 text-center">
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[#135FAE]">
              <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-medium text-slate-900">{loc("verify_title", "Verify Mobile Number")}</h3>
            <p className="text-sm leading-relaxed text-slate-500">
              {loc("verify_desc", "Verification code sent to number")} <br />
              <span dir="ltr" className="mx-1 text-base font-medium text-slate-900">
                {fullPhone}
              </span>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("phone");
                }}
                className="mr-1 text-xs font-medium text-[#135FAE] underline hover:text-[#104a8a]"
              >
                {loc("change_number", "Change Number")}
              </button>
            </p>
            {debugOtp ? (
              <p className="text-xs text-amber-600">
                {loc("debug_otp", "Debug OTP")}: {debugOtp}
              </p>
            ) : null}
          </div>

          <input
            type="text"
            name="otp"
            inputMode="numeric"
            placeholder="- - - - - -"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-5 text-center text-3xl font-medium tracking-[0.5em] text-slate-900 shadow-sm outline-none transition-all placeholder:text-slate-200 focus:border-[#135FAE] focus:ring-4 focus:ring-blue-500/10"
            maxLength={6}
          />

          <AuthErrorBox message={error} />

          <button type="submit" disabled={loading} className={authButtonClass}>
            {loading ? loc("verifying", "Verifying...") : loc("verify_button", "Verify Login")}
          </button>

          <div className="text-center">
            <p className="text-sm font-normal text-slate-500">
              {loc("did_not_receive", "Didn't receive the code?")}{" "}
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="font-medium text-[#135FAE] hover:underline"
              >
                {loc("resend", "Resend")}
              </button>
            </p>
          </div>
        </form>
      )}
    </>
  );
}

export default function LoginForm() {
  return (
    <Suspense fallback={null}>
      <DesktopLoginFormInner />
    </Suspense>
  );
}
