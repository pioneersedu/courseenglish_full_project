"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import MobileAuthBottomActions from "@/components/auth/mobile/mobile-auth-bottom-actions";
import MobileAuthPageHeader from "@/components/auth/mobile/mobile-auth-page-header";
import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import { mobileAuthInputClass, mobileAuthLabelClass } from "@/components/auth/mobile/mobile-auth-ui";
import { PasswordToggleButton } from "@/components/shared/auth-ui";
import { useLocale } from "@/components/providers/locale-provider";
import { getDashboardPath, getStoredAuthToken, setBookingPassword } from "@/lib/auth";

export default function MobileSetPasswordPage() {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.set_password.${key}`, fallback);

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getStoredAuthToken()) {
      router.push("/login/sign-in");
    }
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!getStoredAuthToken()) {
      router.push("/login/sign-in");
      return;
    }

    if (password.length < 8) {
      setError(loc("error_min_length", "Password must be at least 8 characters."));
      return;
    }

    if (password !== passwordConfirmation) {
      setError(loc("error_mismatch", "Passwords do not match."));
      return;
    }

    try {
      setLoading(true);
      await setBookingPassword({
        password,
        password_confirmation: passwordConfirmation,
      });
      router.push(getDashboardPath("lg_student"));
    } catch (err) {
      setError(err.message || loc("error_failed", "Failed to set password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileAuthShell backHref="/student/account">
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

          <MobileAuthBottomActions
            error={error}
            loading={loading}
            submitLabel={loc("save_button", "Save & Continue")}
            loadingLabel={loc("saving", "Saving...")}
          />
        </form>
      </div>
    </MobileAuthShell>
  );
}
