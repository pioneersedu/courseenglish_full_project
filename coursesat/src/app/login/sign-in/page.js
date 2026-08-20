"use client";

import { Suspense } from "react";

import MobileLoginPage from "@/components/auth/mobile/mobile-login-page";
import AuthLayout from "@/components/shared/auth-layout";
import LoginForm from "@/components/shared/login-form";
import { useLocale } from "@/components/providers/locale-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";

function LoginSignInPageContent() {
  const { t } = useLocale();
  const isDesktop = useIsDesktop(false);

  if (!isDesktop) {
    return <MobileLoginPage />;
  }

  return (
    <AuthLayout
      title={t("pages.login.title", "Welcome Back")}
      subtitle={t(
        "pages.login.subtitle",
        "Log in to track your applications and view your booking details.",
      )}
    >
      <LoginForm />
    </AuthLayout>
  );
}

export default function LoginSignInPage() {
  return (
    <Suspense fallback={null}>
      <LoginSignInPageContent />
    </Suspense>
  );
}
