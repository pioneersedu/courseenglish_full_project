"use client";

import { useEffect, useRef, useState } from "react";
import {
  filterPioneersQualifyingForDisplay,
  resolveQualifyingPioneersDiscounts,
  resolveUpcomingPioneersTiers,
} from "@/lib/pioneers-discount";

export function useDiscountPopupOnWeekChange({
  weeks,
  pioneersDiscounts = [],
  currency,
  enabled = true,
}) {
  const [popup, setPopup] = useState(null);
  const skipInitial = useRef(true);
  const prevWeeks = useRef(weeks);

  useEffect(() => {
    if (!enabled || !pioneersDiscounts.length) return;

    if (skipInitial.current) {
      skipInitial.current = false;
      prevWeeks.current = weeks;
      return;
    }

    if (prevWeeks.current === weeks) return;
    prevWeeks.current = weeks;

    const qualifying = filterPioneersQualifyingForDisplay(
      resolveQualifyingPioneersDiscounts(weeks, pioneersDiscounts, currency),
    );
    const upcoming = resolveUpcomingPioneersTiers(weeks, pioneersDiscounts);

    setPopup({ qualifying, upcoming, weeks });
  }, [weeks, pioneersDiscounts, currency, enabled]);

  return {
    popup,
    closePopup: () => setPopup(null),
  };
}
