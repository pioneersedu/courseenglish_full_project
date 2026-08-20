"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import { mobileAuthButtonClass, mobileAuthOutlineButtonClass } from "@/components/auth/mobile/mobile-auth-ui";
import { useLocale } from "@/components/providers/locale-provider";

function MobileAuthWelcomeInner() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const redirectQuery = redirect ? `?redirect=${encodeURIComponent(redirect)}` : "";
  const { t } = useLocale();
  const loc = (key, fallback = "") => t(`pages.login.${key}`, fallback);

  return (
    <MobileAuthShell showBack={false}>
      <div className="mx-auto w-full max-w-md pt-4">
        <div className="mb-10 text-start">
          <h1 className="mb-3 text-[30px] font-bold leading-[1.25] text-[#102233]">
            {loc("welcome_title", "Welcome")}{" "}
            <span aria-hidden="true" className="inline-block">
              👋
            </span>
          </h1>
          <p className="text-[15px] leading-[1.65] text-[#475569]">
            {loc(
              "welcome_subtitle",
              "Log in to access your account and manage your favorite courses.",
            )}
          </p>
        </div>

        <div className="space-y-3">
          <Link href={`/login/sign-in${redirectQuery}`} className={mobileAuthButtonClass}>
            {loc("welcome_sign_in", "Log In")}
          </Link>
          <Link href={`/signup${redirectQuery}`} className={mobileAuthOutlineButtonClass}>
            {loc("welcome_sign_up", "Create New Account")}
          </Link>
        </div>
      </div>
    </MobileAuthShell>
  );
}

export default function MobileAuthWelcome() {
  return (
    <Suspense fallback={null}>
      <MobileAuthWelcomeInner />
    </Suspense>
  );
}
