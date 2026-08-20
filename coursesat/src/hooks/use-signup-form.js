"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AUTH_COUNTRIES } from "@/lib/auth-countries";
import { getDashboardPath, register, saveAuthSession } from "@/lib/auth";
import { getReferralCodeForRequest } from "@/lib/referral";

export function useSignupForm(loc) {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    password: "",
    agreed: true,
  });
  const [country, setCountry] = useState(AUTH_COUNTRIES[0]);
  const [countryOpen, setCountryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const onChange = (field) => (event) => {
    const value = field === "agreed" ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim() || !form.phone.trim() || !form.password.trim()) {
      setError(loc("error_required", "Name, mobile number, and password are required."));
      return;
    }

    if (!form.agreed) {
      setError(loc("error_terms", "You must agree to the Terms and Conditions."));
      return;
    }

    try {
      setLoading(true);

      let finalPhone = form.phone.trim();
      if (finalPhone && !finalPhone.startsWith("+")) {
        finalPhone = finalPhone.replace(/^0+(?=\d)/, "");
        finalPhone = `${country.dial}${finalPhone}`;
      }

      const referralCode = getReferralCodeForRequest();
      const payload = {
        name: form.name.trim(),
        phone: finalPhone,
        password: form.password,
        role: "lg_student",
        ...(referralCode ? { referral_code: referralCode } : {}),
      };

      const data = await register(payload);

      saveAuthSession(data);
      router.push(getDashboardPath(data?.user?.role));
    } catch (err) {
      setError(err.message || loc("error_failed", "Failed to create account."));
    } finally {
      setLoading(false);
    }
  };

  return {
    form,
    country,
    setCountry,
    countryOpen,
    setCountryOpen,
    loading,
    error,
    showPassword,
    setShowPassword,
    onChange,
    handleSubmit,
  };
}
