"use client";

import { Suspense } from "react";

import MobileSetPasswordPage from "@/components/auth/mobile/mobile-set-password-page";
import AuthLayout from "@/components/shared/auth-layout";
import SetPasswordForm from "@/components/shared/set-password-form";
import { useLocale } from "@/components/providers/locale-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";

function SetPasswordPageContent() {
  const { t } = useLocale();
  const isDesktop = useIsDesktop(false);

  if (!isDesktop) {
    return <MobileSetPasswordPage />;
  }

  return (
    <AuthLayout
      title={t("pages.set_password.title", "Set Your Password")}
      subtitle={t(
        "pages.set_password.subtitle",
        "To complete your account setup, please set a new password.",
      )}
    >
      <SetPasswordForm />
    </AuthLayout>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <SetPasswordPageContent />
    </Suspense>
  );
}
