"use client";

import { Suspense } from "react";

import MobileForgetPage from "@/components/auth/mobile/mobile-forget-page";
import AuthLayout from "@/components/shared/auth-layout";
import ForgetForm from "@/components/shared/forget-form";
import { useLocale } from "@/components/providers/locale-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";

function ForgetPageContent() {
  const { t } = useLocale();
  const isDesktop = useIsDesktop(false);

  if (!isDesktop) {
    return <MobileForgetPage />;
  }

  return (
    <AuthLayout
      title={t("pages.forget.title", "Reset Password")}
      subtitle={t(
        "pages.forget.subtitle",
        "Enter your registered email address to receive a password reset link.",
      )}
    >
      <ForgetForm />
    </AuthLayout>
  );
}

export default function ForgetPage() {
  return (
    <Suspense fallback={null}>
      <ForgetPageContent />
    </Suspense>
  );
}
