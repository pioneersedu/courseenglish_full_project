"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { AUTH_COUNTRIES } from "@/lib/auth-countries";
import {
  getDashboardPath,
  login,
  saveAuthSession,
  sendLoginOtp,
  verifyLoginOtp,
} from "@/lib/auth";

function looksLikeEmail(value) {
  return String(value || "").includes("@");
}

function buildFullPhone(phone, country) {
  const trimmed = String(phone || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("+")) return trimmed;
  const local = trimmed.replace(/^0+(?=\d)/, "");
  return `${country.dial}${local}`;
}

export function useLoginForm(loc, { defaultMode = "password" } = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "";

  const [mode, setMode] = useState(defaultMode);
  const [step, setStep] = useState("phone");
  const [country, setCountry] = useState(AUTH_COUNTRIES[0]);
  const [countryOpen, setCountryOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [debugOtp, setDebugOtp] = useState("");

  const identifierIsEmail = useMemo(() => looksLikeEmail(identifier), [identifier]);

  const fullPhone = useMemo(() => buildFullPhone(phone, country), [phone, country]);

  const passwordIdentifier = useMemo(() => {
    const raw = identifier.trim();
    if (!raw) return "";
    if (looksLikeEmail(raw)) return raw;
    return buildFullPhone(raw, country);
  }, [identifier, country]);

  const navigateAfterLogin = (data) => {
    if (redirectTo && redirectTo.startsWith("/")) {
      router.push(redirectTo);
    } else {
      router.push(getDashboardPath(data?.user?.role));
    }
  };

  const handleSendCode = async (event) => {
    event.preventDefault();
    setError("");
    setDebugOtp("");
    if (!fullPhone) {
      setError(loc("error_phone_required", "Enter your mobile number."));
      return;
    }
    try {
      setLoading(true);
      const data = await sendLoginOtp({ phone: fullPhone });
      if (data?.debug_otp) setDebugOtp(String(data.debug_otp));
      setStep("otp");
    } catch (err) {
      setError(err.message || loc("error_otp_send", "Failed to send verification code."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError("");
    if (!otp.trim() || otp.trim().length !== 6) {
      setError(loc("error_otp_required", "Enter the 6-digit code."));
      return;
    }
    try {
      setLoading(true);
      const data = await verifyLoginOtp({ phone: fullPhone, otp: otp.trim() });
      saveAuthSession(data);
      navigateAfterLogin(data);
    } catch (err) {
      setError(err.message || loc("error_otp_verify", "Invalid verification code."));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setDebugOtp("");
    try {
      setLoading(true);
      const data = await sendLoginOtp({ phone: fullPhone });
      if (data?.debug_otp) setDebugOtp(String(data.debug_otp));
    } catch (err) {
      setError(err.message || loc("error_otp_send", "Failed to send verification code."));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (event) => {
    event.preventDefault();
    setError("");
    if (!passwordIdentifier || !password) {
      setError(loc("error_identifier_pass", "Enter phone or email, and password."));
      return;
    }
    try {
      setLoading(true);
      const data = await login({ identifier: passwordIdentifier, password });
      saveAuthSession(data);
      navigateAfterLogin(data);
    } catch (err) {
      setError(err.message || loc("error_login_failed", "Login failed."));
    } finally {
      setLoading(false);
    }
  };

  const switchToOtp = () => {
    setError("");
    setDebugOtp("");
    setMode("otp");
    setStep("phone");
  };

  const switchToPassword = () => {
    setError("");
    setDebugOtp("");
    setMode("password");
  };

  return {
    mode,
    step,
    country,
    setCountry,
    countryOpen,
    setCountryOpen,
    phone,
    setPhone,
    otp,
    setOtp,
    identifier,
    setIdentifier,
    identifierIsEmail,
    password,
    setPassword,
    rememberMe,
    setRememberMe,
    loading,
    error,
    showPassword,
    setShowPassword,
    fullPhone,
    debugOtp,
    handleSendCode,
    handleVerify,
    handleResend,
    handlePasswordLogin,
    switchToOtp,
    switchToPassword,
    setError,
    setStep,
    redirectTo,
    // backward-compatible aliases used by older JSX during transition
    email: identifier,
    setEmail: setIdentifier,
  };
}
