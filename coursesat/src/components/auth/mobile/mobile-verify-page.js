"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import MobileAuthBottomActions from "@/components/auth/mobile/mobile-auth-bottom-actions";
import MobileAuthPageHeader from "@/components/auth/mobile/mobile-auth-page-header";
import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import MobileOtpInputs from "@/components/auth/mobile/mobile-otp-inputs";
import { useLocale } from "@/components/providers/locale-provider";
import { useVerifyOtpForm } from "@/hooks/use-verify-otp-form";

function MobileVerifyPageInner() {
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") || "+966 478 55 966";
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.verify.${key}`, fallback);

  const {
    code,
    setCode,
    loading,
    error,
    secondsLeft,
    formattedTimer,
    handleSubmit,
    handleResend,
  } = useVerifyOtpForm(loc);

  return (
    <MobileAuthShell backHref="/forget">
      <div className="flex min-h-[calc(100dvh-140px)] flex-1 flex-col">
        <MobileAuthPageHeader
          title={loc("title", "Enter verification code")}
          subtitle={
            <>
              {loc("subtitle", "Enter the code sent to")}{" "}
              <span dir="ltr" className="font-semibold text-[#102233]">
                {phone}
              </span>
            </>
          }
        />

        <form className="flex flex-1 flex-col" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <MobileOtpInputs value={code} onChange={setCode} length={6} isRtl={isRtl} />

            <p className="text-center text-[14px] text-[#64748B]">
              {loc("resend_after", "Resend code again after")}{" "}
              <button
                type="button"
                onClick={handleResend}
                disabled={secondsLeft > 0}
                className={`font-semibold ${secondsLeft > 0 ? "text-[#0070CD]" : "text-[#0070CD] underline"}`}
              >
                {formattedTimer}
              </button>
            </p>
          </div>

          <MobileAuthBottomActions
            error={error}
            loading={loading}
            submitLabel={loc("verify_button", "Verify")}
            loadingLabel={loc("verifying", "Verifying...")}
          />
        </form>
      </div>
    </MobileAuthShell>
  );
}

export default function MobileVerifyPage() {
  return (
    <Suspense fallback={null}>
      <MobileVerifyPageInner />
    </Suspense>
  );
}
