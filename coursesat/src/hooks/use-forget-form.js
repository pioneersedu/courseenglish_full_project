"use client";

import { useState } from "react";

import { requestPasswordReset } from "@/lib/auth";

export function useForgetForm(loc) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sentEmail, setSentEmail] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError(loc("error_email", "Email is required."));
      return;
    }

    try {
      setLoading(true);
      await requestPasswordReset(email.trim());
      setSentEmail(email.trim());
    } catch (err) {
      setError(err.message || loc("error_failed", "Failed to send reset link."));
    } finally {
      setLoading(false);
    }
  };

  return {
    email,
    setEmail,
    loading,
    error,
    sentEmail,
    handleSubmit,
  };
}
