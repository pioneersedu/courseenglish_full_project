"use client";

import { Suspense, useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  captureReferralFromUrl,
  getStoredReferral,
  isBookingReference,
  persistReferralCodeSync,
  syncReferralInBrowserUrl,
} from "@/lib/referral";

function ReferralCaptureInner() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useLayoutEffect(() => {
    if (pathname?.startsWith("/booking/confirmation")) return;

    const ref = searchParams.get("ref") || searchParams.get("referral");
    if (ref && !isBookingReference(ref)) {
      persistReferralCodeSync(ref);
      syncReferralInBrowserUrl(ref);
      captureReferralFromUrl(searchParams);
      return;
    }

    const stored = getStoredReferral();
    if (stored?.code) {
      syncReferralInBrowserUrl(stored.code);
    }
  }, [pathname, searchParams]);

  return null;
}

export default function ReferralCapture() {
  return (
    <Suspense fallback={null}>
      <ReferralCaptureInner />
    </Suspense>
  );
}
