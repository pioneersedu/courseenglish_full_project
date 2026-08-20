"use client";

import { useEffect, useState } from "react";

export function useVerifyOtpForm(loc, { length = 6, initialSeconds = 55 } = {}) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;

    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (code.length !== length) {
      setError(loc("error_code", `Enter the ${length}-digit verification code.`));
      return;
    }

    setLoading(true);
    setError(loc("coming_soon", "Verification will be added when the backend endpoint is ready."));
    setLoading(false);
  };

  const handleResend = () => {
    if (secondsLeft > 0) return;
    setSecondsLeft(initialSeconds);
    setCode("");
    setError("");
  };

  return {
    code,
    setCode,
    loading,
    error,
    secondsLeft,
    formattedTimer,
    handleSubmit,
    handleResend,
  };
}
