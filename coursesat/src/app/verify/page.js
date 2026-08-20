"use client";

import { Suspense } from "react";

import MobileVerifyPage from "@/components/auth/mobile/mobile-verify-page";
import AuthLayout from "@/components/shared/auth-layout";
import VerifyForm from "@/components/shared/verify-form";
import { useLocale } from "@/components/providers/locale-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";

function VerifyPageContent() {
  const { t } = useLocale();
  const isDesktop = useIsDesktop(false);

  if (!isDesktop) {
    return <MobileVerifyPage />;
  }

  return (
    <AuthLayout
      title={t("pages.verify.title", "Verify your account")}
      subtitle={t("pages.verify.subtitle", "Enter the 4-digit code sent to your email.")}
    >
      <VerifyForm />
    </AuthLayout>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyPageContent />
    </Suspense>
  );
}
