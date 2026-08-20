"use client";

import MobileAuthBottomActions from "@/components/auth/mobile/mobile-auth-bottom-actions";
import MobileAuthPageHeader from "@/components/auth/mobile/mobile-auth-page-header";
import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import { mobileAuthInputClass, mobileAuthLabelClass } from "@/components/auth/mobile/mobile-auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { useForgetForm } from "@/hooks/use-forget-form";

function EmailSentView({ email, loc }) {
  return (
    <div className="flex flex-1 flex-col pt-4">
      <div className="mb-8 flex justify-center">
        <div className="relative">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#EAF3FB]">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 7.5C4 6.67 4.67 6 5.5 6h13c.83 0 1.5.67 1.5 1.5v9c0 .83-.67 1.5-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-9Z"
                stroke="#0070CD"
                strokeWidth="1.5"
              />
              <path d="m5 8 7 5 7-5" stroke="#0070CD" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-[0_2px_8px_rgba(16,34,51,0.08)]">
            <span className="text-xs text-[#64748B]">...</span>
          </span>
        </div>
      </div>

      <MobileAuthPageHeader
        title={loc("email_sent_title", "Check your email")}
        subtitle={
          <>
            {loc("email_sent_subtitle", "We sent a password reset link to your email")}{" "}
            <span dir="ltr" className="font-semibold text-[#102233]">
              {email}
            </span>
          </>
        }
      />
    </div>
  );
}

export default function MobileForgetPage() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.forget.${key}`, fallback);
  const { email, setEmail, loading, error, sentEmail, handleSubmit } = useForgetForm(loc);

  return (
    <MobileAuthShell backHref="/login/sign-in">
      <div className="flex min-h-[calc(100dvh-140px)] flex-1 flex-col">
        {sentEmail ? (
          <EmailSentView email={sentEmail} loc={loc} />
        ) : (
          <>
            <MobileAuthPageHeader title={loc("title")} subtitle={loc("subtitle")} />

            <form className="flex flex-1 flex-col" onSubmit={handleSubmit}>
              <div>
                <label className={mobileAuthLabelClass}>{loc("email", "Email Address")}</label>
                <input
                  type="email"
                  name="email"
                  placeholder={loc("placeholder_email", "Enter email address")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={`${mobileAuthInputClass} ${isRtl ? "text-right" : "text-left"}`}
                  dir={direction}
                />
              </div>

              <MobileAuthBottomActions
                error={error}
                loading={loading}
                submitLabel={loc("reset_button", "Reset Password")}
                loadingLabel={loc("sending", "Sending...")}
              />
            </form>
          </>
        )}
      </div>
    </MobileAuthShell>
  );
}
