"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";

function ProfileBottomSheet({ open, onClose, title, children, footer }) {
  const { direction } = useLocale();

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center lg:items-center lg:p-6" dir={direction}>
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className="relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-[24px] bg-white px-5 pb-[calc(env(safe-area-inset-bottom,0px)+24px)] pt-3 shadow-[0_-8px_40px_rgba(16,34,51,0.12)] lg:max-w-[460px] lg:rounded-[24px] lg:px-6 lg:pb-6 lg:pt-5 lg:shadow-[0_24px_60px_rgba(16,34,51,0.18)]"
        role="dialog"
        aria-modal="true"
      >
        <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-[#D1D5DB] lg:hidden" />

        <div className="mb-4 flex items-start">
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center text-[22px] leading-none text-[#102233]"
            aria-label="Close"
          >
            ×
          </button>
          <h2 className="flex-1 px-2 text-center text-[17px] font-semibold leading-snug text-[#102233]">
            {title}
          </h2>
          <span className="h-9 w-9 shrink-0" aria-hidden="true" />
        </div>

        <div className="px-1">{children}</div>

        {footer ? <div className="mt-6 px-1">{footer}</div> : null}
      </div>
    </div>
  );
}

function PhonePrefix() {
  return (
    <div className="flex h-full shrink-0 items-center gap-2 border-s border-[#E2E8F0] px-3">
      <Image
        src="/assets/flags/sa.svg"
        alt=""
        width={22}
        height={16}
        className="h-4 w-[22px] rounded-sm object-cover"
        unoptimized
      />
      <span className="whitespace-nowrap text-[14px] font-medium text-[#102233]" dir="ltr">
        +966
      </span>
      <FontAwesomeIcon icon={faChevronDown} className="text-[10px] text-slate-400" />
    </div>
  );
}

function SheetPrimaryButton({ children, onClick, disabled = false, loading = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className="w-full rounded-2xl bg-[#0070CD] py-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#005EB3] disabled:opacity-60"
    >
      {loading ? "..." : children}
    </button>
  );
}

function PasswordField({ label, value, onChange, placeholder, show, onToggle, isRtl }) {
  return (
    <div className="space-y-2">
      <label className={`block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
        {label}
      </label>
      <div
        className="flex h-[52px] items-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(16,34,51,0.04)] focus-within:border-[#0070CD] focus-within:ring-1 focus-within:ring-[#0070CD]/25"
        dir={isRtl ? "rtl" : "ltr"}
      >
        <button
          type="button"
          onClick={onToggle}
          className="flex h-full shrink-0 items-center px-4 text-[#94A3B8]"
          aria-label={show ? "Hide password" : "Show password"}
        >
          <FontAwesomeIcon icon={show ? faEye : faEyeSlash} className="text-[15px]" />
        </button>
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={`h-full min-w-0 flex-1 bg-transparent px-1 text-[15px] text-[#102233] placeholder:text-slate-400 outline-none ${isRtl ? "text-right" : "text-left"}`}
        />
      </div>
    </div>
  );
}

function OtpDigitInputs({ digits, onChange }) {
  const refs = useRef([]);

  const setDigit = (index, char) => {
    const next = [...digits];
    next[index] = char.replace(/\D/g, "").slice(-1);
    onChange(next);
    if (char && index < digits.length - 1) {
      refs.current[index + 1]?.focus();
    }
  };

  const onKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex justify-center gap-2.5" dir="ltr">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          className={`h-[52px] w-[46px] rounded-xl border bg-white text-center text-[20px] font-semibold text-[#102233] outline-none transition ${
            digit ? "border-[#0070CD] ring-1 ring-[#0070CD]/25" : "border-[#E2E8F0]"
          }`}
        />
      ))}
    </div>
  );
}

export function formatProfilePhoneDisplay(phone = "") {
  const digits = String(phone).replace(/^(\+966|966)/, "").replace(/\D/g, "");
  if (digits.length >= 9) {
    return `+966 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return digits ? `+966 ${digits}` : "+966";
}

export function ProfileChangePhoneSheet({ open, onClose, initialPhone = "", onSubmit, loading = false, loc }) {
  const { direction } = useLocale();
  const isRtl = direction === "rtl";
  const [phone, setPhone] = useState(initialPhone);

  useEffect(() => {
    if (open) setPhone(initialPhone);
  }, [open, initialPhone]);

  return (
    <ProfileBottomSheet
      open={open}
      onClose={onClose}
      title={loc("change_phone_title", "Change mobile number")}
      footer={
        <SheetPrimaryButton
          loading={loading}
          disabled={!phone.trim()}
          onClick={() => onSubmit(phone.trim())}
        >
          {loc("change_phone_submit", "Update mobile number")}
        </SheetPrimaryButton>
      }
    >
      <div className="space-y-2">
        <label className={`block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
          {loc("phone", "Mobile number")}
        </label>
        <div
          className="flex h-[52px] items-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(16,34,51,0.04)] focus-within:border-[#0070CD] focus-within:ring-1 focus-within:ring-[#0070CD]/25"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <PhonePrefix />
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value.replace(/\D/g, "").slice(0, 9))}
            placeholder={loc("phone_placeholder", "5xxxxxxxx")}
            className={`h-full min-w-0 flex-1 bg-transparent px-4 text-[15px] text-[#102233] placeholder:text-slate-400 outline-none ${isRtl ? "text-right" : "text-left"}`}
            dir="ltr"
          />
        </div>
      </div>
    </ProfileBottomSheet>
  );
}

export function ProfileOtpSheet({
  open,
  onClose,
  phoneDisplay,
  onVerify,
  loading = false,
  loc,
  otpEnabled = false,
}) {
  const { direction } = useLocale();
  const isRtl = direction === "rtl";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [seconds, setSeconds] = useState(55);

  useEffect(() => {
    if (!open) return undefined;
    setDigits(["", "", "", "", "", ""]);
    setSeconds(55);
    const timer = setInterval(() => {
      setSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [open]);

  const formattedTime = `00:${String(seconds).padStart(2, "0")}`;

  return (
    <ProfileBottomSheet
      open={open}
      onClose={onClose}
      title={loc("otp_title", "Enter verification code")}
      footer={
        <SheetPrimaryButton loading={loading} onClick={() => onVerify(digits.join(""))}>
          {loc("otp_verify", "Verify")}
        </SheetPrimaryButton>
      }
    >
      <p className={`text-center text-[14px] leading-7 text-[#64748B] ${isRtl ? "text-right" : "text-left"}`}>
        {loc("otp_subtitle", "Please enter the 6-digit code sent to {phone}").replace("{phone}", phoneDisplay)}
      </p>

      <div className="mt-6">
        <OtpDigitInputs digits={digits} onChange={setDigits} />
      </div>

      <p className={`mt-5 text-center text-[14px] text-[#64748B] ${isRtl ? "text-right" : "text-left"}`}>
        {loc("otp_resend", "Resend code in")}{" "}
        <span className="font-medium text-[#0070CD]">{formattedTime}</span>
      </p>

      {!otpEnabled ? (
        <p className="mt-3 text-center text-[12px] text-slate-400">
          {loc("otp_disabled_hint", "OTP verification is coming soon. You can continue without a code for now.")}
        </p>
      ) : null}
    </ProfileBottomSheet>
  );
}

export function ProfileChangePasswordSheet({ open, onClose, onSubmit, loading = false, loc }) {
  const { direction } = useLocale();
  const isRtl = direction === "rtl";
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setError("");
  }, [open]);

  const handleSubmit = async () => {
    if (!currentPassword.trim()) {
      setError(loc("current_password_required", "Enter your current password."));
      return;
    }
    if (newPassword.length < 8) {
      setError(loc("password_min", "Password must be at least 8 characters."));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(loc("password_mismatch", "Passwords do not match."));
      return;
    }
    if (newPassword === currentPassword) {
      setError(loc("password_same_as_current", "New password must be different from the current password."));
      return;
    }

    setError("");
    try {
      await onSubmit({ currentPassword, newPassword, confirmPassword });
    } catch (err) {
      setError(err?.message || loc("error", "Something went wrong"));
    }
  };

  return (
    <ProfileBottomSheet
      open={open}
      onClose={onClose}
      title={loc("change_password_title", "Change password")}
      footer={
        <SheetPrimaryButton
          loading={loading}
          disabled={!currentPassword || !newPassword || !confirmPassword}
          onClick={handleSubmit}
        >
          {loc("change_password_submit", "Update password")}
        </SheetPrimaryButton>
      }
    >
      <div className="space-y-4">
        <PasswordField
          label={loc("current_password", "Current password")}
          value={currentPassword}
          onChange={setCurrentPassword}
          placeholder={loc("current_password_placeholder", "Enter current password")}
          show={showCurrent}
          onToggle={() => setShowCurrent((prev) => !prev)}
          isRtl={isRtl}
        />
        <PasswordField
          label={loc("new_password", "New password")}
          value={newPassword}
          onChange={setNewPassword}
          placeholder={loc("new_password_placeholder", "Enter new password")}
          show={showNew}
          onToggle={() => setShowNew((prev) => !prev)}
          isRtl={isRtl}
        />
        <PasswordField
          label={loc("confirm_password", "Confirm new password")}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder={loc("confirm_password_placeholder", "Confirm new password")}
          show={showConfirm}
          onToggle={() => setShowConfirm((prev) => !prev)}
          isRtl={isRtl}
        />
        {error ? <p className="text-center text-sm text-[#EF4444]">{error}</p> : null}
      </div>
    </ProfileBottomSheet>
  );
}
