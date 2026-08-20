"use client";

import { useEffect, useRef } from "react";
import {
  buildInstituteSelectionQuery,
  formatInstituteQueryDate,
} from "@/lib/institute-booking-url";
import { syncReferralInBrowserUrl } from "@/lib/referral";

/** Updates the browser URL without triggering a Next.js navigation / data refetch. */
export function useInstituteDetailsUrlSync(slug, selections) {
  const skipSelectionSync = useRef(true);

  useEffect(() => {
    syncReferralInBrowserUrl();
  }, [slug]);

  useEffect(() => {
    if (!slug || typeof window === "undefined") return;

    if (skipSelectionSync.current) {
      skipSelectionSync.current = false;
      syncReferralInBrowserUrl();
      return;
    }

    const query = buildInstituteSelectionQuery({
      courseId: selections.courseId,
      weeks: selections.weeks,
      accommodationId: selections.accommodationId,
      pickupId: selections.pickupId,
      startDate: formatInstituteQueryDate(selections.startDate),
      extras: selections.extras,
      accAge: selections.accAge,
      addonCodes: selections.addonCodes,
      studentUserId: selections.studentUserId,
      agentStudentId: selections.agentStudentId,
    });

    const nextPath = `/language-institutes/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`;
    const currentPath = `${window.location.pathname}${window.location.search}`;

    if (currentPath !== nextPath) {
      window.history.replaceState(window.history.state, "", nextPath);
    }
  }, [
    slug,
    selections.courseId,
    selections.weeks,
    selections.accommodationId,
    selections.pickupId,
    selections.startDate,
    selections.extras,
    selections.accAge,
    selections.addonCodes,
    selections.studentUserId,
    selections.agentStudentId,
  ]);
}
