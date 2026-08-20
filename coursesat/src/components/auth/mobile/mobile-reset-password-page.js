"use client";

import { Suspense } from "react";

import MobileAuthBottomActions from "@/components/auth/mobile/mobile-auth-bottom-actions";
import MobileAuthPageHeader from "@/components/auth/mobile/mobile-auth-page-header";
import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import { MobileAuthErrorBox, mobileAuthInputClass, mobileAuthLabelClass } from "@/components/auth/mobile/mobile-auth-ui";
import { PasswordToggleButton } from "@/components/shared/auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { useResetPasswordForm } from "@/hooks/use-reset-password-form";

function MobileResetPasswordFormInner() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.reset_password.${key}`, fallback);

  const {
    password,
    setPassword,
    passwordConfirmation,
    setPasswordConfirmation,
    showPassword,
    setShowPassword,
    showConfirm,
    setShowConfirm,
    loading,
    error,
    success,
    handleSubmit,
  } = useResetPasswordForm(loc);

  return (
    <MobileAuthShell backHref="/login/sign-in">
      <div className="flex min-h-[calc(100dvh-140px)] flex-1 flex-col">
        <MobileAuthPageHeader title={loc("title")} subtitle={loc("subtitle")} />

        <form className="flex flex-1 flex-col" onSubmit={handleSubmit}>
          <div className="space-y-5">
            <div>
              <label className={mobileAuthLabelClass}>{loc("new_password", "New Password")}</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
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

            <div>
              <label className={mobileAuthLabelClass}>{loc("confirm_password", "Confirm Password")}</label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  name="password_confirmation"
                  placeholder={loc("placeholder_confirm", "••••••••••••")}
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  className={`${mobileAuthInputClass} ${isRtl ? "pl-12 text-right" : "pr-12 text-left"}`}
                  dir={direction}
                />
                <PasswordToggleButton
                  show={showConfirm}
                  onToggle={() => setShowConfirm(!showConfirm)}
                  isRtl={isRtl}
                />
              </div>
            </div>
          </div>

          <div className="mt-auto w-full space-y-3 pb-10">
            <MobileAuthErrorBox message={error} />
            {success ? (
              <div className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-center text-sm text-green-700">
                {success}
              </div>
            ) : null}
            <button
              type="submit"
              disabled={loading || !!success}
              className="flex h-[52px] w-full items-center justify-center rounded-2xl bg-[#0070CD] text-[16px] font-semibold text-white shadow-[0_4px_14px_rgba(0,112,205,0.22)] transition hover:bg-[#005fa8] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? loc("resetting", "Resetting...") : loc("reset_button", "Confirm")}
            </button>
          </div>
        </form>
      </div>
    </MobileAuthShell>
  );
}

export default function MobileResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <MobileResetPasswordFormInner />
    </Suspense>
  );
}
