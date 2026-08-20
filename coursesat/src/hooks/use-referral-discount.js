"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import { getStoredAuthUser } from "@/lib/auth";
import {
  applyReferralCode,
  captureReferralFromUrl,
  getStoredReferral,
  isBookingReference,
  persistReferralCodeSync,
  syncReferralInBrowserUrl,
} from "@/lib/referral";

/**
 * Resolves and auto-applies a referral code from the URL (?ref=) or localStorage.
 * Used on institute details and booking pages.
 */
export function useReferralDiscount({ isArabic = false, onApplied } = {}) {
  const searchParams = useSearchParams();
  const autoApplyStarted = useRef(false);

  const [appliedReferral, setAppliedReferral] = useState(null);
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [referralApplying, setReferralApplying] = useState(false);
  const [referralError, setReferralError] = useState("");

  const applyResolved = useCallback((data, code) => {
    const entry = {
      code: data.referral_code || String(code).toUpperCase(),
      referrer_type: data.referrer_type,
      referrer_name: data.referrer_name,
      discount_percent: data.discount_percent,
    };
    setAppliedReferral(entry);
    setReferralCodeInput(entry.code);
    syncReferralInBrowserUrl(entry.code);
    onApplied?.(entry);
    return entry;
  }, [onApplied]);

  const handleApplyReferral = useCallback(async (codeOverride) => {
    const code = (codeOverride || referralCodeInput).trim();
    if (!code) {
      setReferralError(isArabic ? "يرجى إدخال كود الإحالة" : "Please enter a referral code.");
      return;
    }

    setReferralApplying(true);
    setReferralError("");

    try {
      const authUser = getStoredAuthUser();
      const data = await applyReferralCode(code);

      if (
        data.referrer_type === "student"
        && authUser?.id
        && Number(data.referrer_user_id) === Number(authUser.id)
      ) {
        throw new Error(isArabic ? "لا يمكنك استخدام كود الإحالة الخاص بك" : "You cannot use your own referral code.");
      }

      applyResolved(data, code);
    } catch (err) {
      setReferralError(err.message || (isArabic ? "كود إحالة غير صالح" : "Invalid referral code."));
    } finally {
      setReferralApplying(false);
    }
  }, [applyResolved, isArabic, referralCodeInput]);

  useEffect(() => {
    if (autoApplyStarted.current) return;

    const refFromUrl = searchParams.get("ref") || searchParams.get("referral");
    const stored = getStoredReferral();
    const code = (refFromUrl && !isBookingReference(refFromUrl) ? refFromUrl : null) || stored?.code;
    if (!code) return;

    autoApplyStarted.current = true;

    (async () => {
      setReferralApplying(true);
      setReferralCodeInput(String(code).toUpperCase());

      try {
        if (refFromUrl && !isBookingReference(refFromUrl)) {
          persistReferralCodeSync(refFromUrl);
          syncReferralInBrowserUrl(refFromUrl);
          await captureReferralFromUrl(searchParams);
        } else if (stored?.code) {
          syncReferralInBrowserUrl(stored.code);
        }

        const latestStored = getStoredReferral();
        if (latestStored?.discount_percent) {
          setAppliedReferral(latestStored);
          setReferralCodeInput(latestStored.code);
          return;
        }

        const data = await applyReferralCode(code);
        const authUser = getStoredAuthUser();

        if (
          data.referrer_type === "student"
          && authUser?.id
          && Number(data.referrer_user_id) === Number(authUser.id)
        ) {
          throw new Error(isArabic ? "لا يمكنك استخدام كود الإحالة الخاص بك" : "You cannot use your own referral code.");
        }

        applyResolved(data, code);
      } catch (err) {
        const fallback = getStoredReferral();
        if (fallback?.discount_percent) {
          setAppliedReferral(fallback);
          setReferralCodeInput(fallback.code);
        } else {
          setReferralError(err.message || (isArabic ? "كود إحالة غير صالح" : "Invalid referral code."));
        }
      } finally {
        setReferralApplying(false);
      }
    })();
  }, [applyResolved, isArabic, searchParams]);

  const referralDiscountPercent = appliedReferral?.discount_percent
    ? Number(appliedReferral.discount_percent)
    : 0;

  return {
    appliedReferral,
    referralCodeInput,
    setReferralCodeInput,
    referralApplying,
    referralError,
    setReferralError,
    handleApplyReferral,
    referralDiscountPercent,
    isReferralApplied: Boolean(appliedReferral?.discount_percent),
  };
}
