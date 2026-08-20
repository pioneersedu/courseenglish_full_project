"use client";

import MobileSignupPage from "@/components/auth/mobile/mobile-signup-page";
import AuthLayout from "@/components/shared/auth-layout";
import SignupForm from "@/components/shared/signup-form";
import { useLocale } from "@/components/providers/locale-provider";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function SignupPage() {
  const { t } = useLocale();
  const isDesktop = useIsDesktop(false);

  if (!isDesktop) {
    return <MobileSignupPage />;
  }

  return (
    <AuthLayout
      title={t("pages.signup.title", "Create Your Account")}
      subtitle={t(
        "pages.signup.subtitle",
        "Create your account to send applications and track your bookings easily.",
      )}
    >
      <SignupForm />
    </AuthLayout>
  );
}
