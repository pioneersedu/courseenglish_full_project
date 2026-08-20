"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { resetPassword } from "@/lib/auth";

export function useResetPasswordForm(loc) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!token || !email) {
      setError(loc("error_invalid_link", "This reset link is invalid or has expired."));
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
      await resetPassword({
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      setSuccess(loc("success", "Your password has been reset successfully."));
      setTimeout(() => router.push("/login/sign-in"), 1500);
    } catch (err) {
      setError(err.message || loc("error_failed", "Failed to reset password."));
    } finally {
      setLoading(false);
    }
  };

  return {
    password,
    setPassword,
    passwordConfirmation,
    setPasswordConfirmation,
    showPassword,
    setShowPassword,
    showConfirm,
    setShowConfirm,
    loading,
    error,
    success,
    handleSubmit,
  };
}
