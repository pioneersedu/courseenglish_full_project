"use client";

import Link from "next/link";
import { Suspense } from "react";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import {
  MobileAuthErrorBox,
  mobileAuthButtonClass,
  mobileAuthFooterClass,
  mobileAuthInputClass,
  mobileAuthLabelClass,
  mobileAuthTabClass,
  mobileAuthTabContainerClass,
} from "@/components/auth/mobile/mobile-auth-ui";
import CountryPhoneInput from "@/components/shared/country-phone-input";
import { PasswordToggleButton } from "@/components/shared/auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { useLoginForm } from "@/hooks/use-login-form";

function SignupPrompt({ loc, redirectTo }) {
  const redirectQuery = redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : "";

  return (
    <p className={mobileAuthFooterClass}>
      {loc("no_account", "Don't have an account?")}{" "}
      <Link href={`/signup${redirectQuery}`} className="font-semibold text-[#0070CD]">
        {loc("create_account", "Create New Account")}
      </Link>
    </p>
  );
}

function LoginActions({ loading, error, loc, redirectTo, submitLabel, loadingLabel }) {
  return (
    <div className="mt-auto w-full space-y-2 pb-10">
      <MobileAuthErrorBox message={error} />
      <button type="submit" disabled={loading} className={mobileAuthButtonClass}>
        {loading ? loadingLabel : submitLabel}
      </button>
      <SignupPrompt loc={loc} redirectTo={redirectTo} />
    </div>
  );
}

function MobileLoginFormInner() {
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
    redirectTo,
  } = useLoginForm(loc, { defaultMode: "password" });

  return (
    <MobileAuthShell backHref="/login">
      <div className="flex min-h-[calc(100dvh-140px)] flex-1 flex-col">
        <div>
          <div className="mb-4 text-start">
            <h1 className="mb-2 text-[30px] font-bold leading-[1.25] text-[#102233]">
              {loc("sign_in_title", "Log In")}
            </h1>
            <p className="max-w-[320px] text-[15px] leading-[1.65] text-[#64748B]">
              {loc("sign_in_subtitle", loc("subtitle"))}
            </p>
          </div>

          <div className={mobileAuthTabContainerClass} dir={direction}>
            <button type="button" onClick={switchToPassword} className={mobileAuthTabClass(mode === "password")}>
              {loc("tab_password", "Password")}
            </button>
            <button type="button" onClick={switchToOtp} className={mobileAuthTabClass(mode === "otp")}>
              {loc("tab_otp", "OTP")}
            </button>
          </div>
        </div>

        {mode === "password" ? (
          <form className="flex flex-1 flex-col" onSubmit={handlePasswordLogin}>
            <div className="space-y-5">
              <div>
                <label className={mobileAuthLabelClass}>{loc("label_identifier", "Phone")}</label>
                {identifierIsEmail ? (
                  <input
                    type="email"
                    name="identifier"
                    autoComplete="username"
                    placeholder={loc("placeholder_identifier_email", "name@example.com")}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    className={`${mobileAuthInputClass} ${isRtl ? "text-right" : "text-left"}`}
                    dir={direction}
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
                    variant="mobile"
                    inputType="text"
                    name="identifier"
                  />
                )}
              </div>

              <div>
                <label className={mobileAuthLabelClass}>{loc("label_password", "Password")}</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    placeholder={loc("placeholder_password", "••••••••••••")}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={`${mobileAuthInputClass} ${isRtl ? "pl-12 text-right" : "pr-12 text-left"}`}
                    dir={direction}
                  />
                  <PasswordToggleButton
                    show={showPassword}
                    onToggle={() => setShowPassword(!showPassword)}
                    isRtl={isRtl}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 text-[13px]" dir={direction}>
                <label className="flex cursor-pointer items-center gap-2 text-[#102233]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#0070CD] focus:ring-[#0070CD]"
                  />
                  <span>{loc("remember_me", "Remember Me")}</span>
                </label>
                <Link href="/forget" className="shrink-0 font-medium text-[#0070CD]">
                  {loc("forgot_password", "Forgot Password?")}
                </Link>
              </div>
            </div>

            <LoginActions
              loading={loading}
              error={error}
              loc={loc}
              redirectTo={redirectTo}
              submitLabel={loc("login_button", "Log In")}
              loadingLabel={loc("logging_in", "Logging in...")}
            />
          </form>
        ) : step === "phone" ? (
          <form className="flex flex-1 flex-col" onSubmit={handleSendCode}>
            <div>
              <label className={mobileAuthLabelClass}>{loc("label_phone", "Mobile Number")}</label>
              <CountryPhoneInput
                country={country}
                onCountryChange={setCountry}
                countryOpen={countryOpen}
                onCountryOpenChange={setCountryOpen}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder={loc("placeholder_phone", "5xxxxxxxx")}
                isRtl={isRtl}
                variant="mobile"
              />
            </div>

            <LoginActions
              loading={loading}
              error={error}
              loc={loc}
              redirectTo={redirectTo}
              submitLabel={loc("send_otp_button", "Send WhatsApp code")}
              loadingLabel={loc("sending", "Sending...")}
            />
          </form>
        ) : (
          <form className="flex flex-1 flex-col space-y-5" onSubmit={handleVerify}>
            <div className="text-center">
              <h3 className="mb-2 text-lg font-semibold text-[#102233]">{loc("verify_title", "Verify Mobile Number")}</h3>
              <p className="text-sm text-[#64748B]">
                {loc("verify_desc", "Verification code sent to number")}{" "}
                <span dir="ltr" className="font-medium text-[#102233]">
                  {fullPhone}
                </span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("phone");
                }}
                className="mt-1 text-sm font-medium text-[#0070CD]"
              >
                {loc("change_number", "Change Number")}
              </button>
              {debugOtp ? (
                <p className="mt-2 text-xs text-amber-600">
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
              className="w-full rounded-2xl border border-[#E5EAF0] bg-white px-4 py-4 text-center text-2xl font-medium tracking-[0.4em] text-[#102233] outline-none focus:border-[#0070CD] focus:ring-2 focus:ring-[#0070CD]/15"
              maxLength={6}
            />

            <div className="mt-auto w-full space-y-3 pb-10">
              <MobileAuthErrorBox message={error} />
              <button type="submit" disabled={loading} className={mobileAuthButtonClass}>
                {loading ? loc("verifying", "Verifying...") : loc("verify_button", "Verify Login")}
              </button>
              <p className="text-center text-sm text-[#64748B]">
                {loc("did_not_receive", "Didn't receive the code?")}{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="font-medium text-[#0070CD]"
                >
                  {loc("resend", "Resend")}
                </button>
              </p>
            </div>
          </form>
        )}
      </div>
    </MobileAuthShell>
  );
}

export default function MobileLoginPage() {
  return (
    <Suspense fallback={null}>
      <MobileLoginFormInner />
    </Suspense>
  );
}
