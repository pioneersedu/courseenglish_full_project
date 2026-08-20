const FREE_FOR_ALIASES = {
  pickup: "pickup",
  airport_pickup: "pickup",
  "airport pickup": "pickup",
  insurance: "insurance",
  registration: "registration",
  registration_fee: "registration",
  material_books: "material_books",
  material: "material_books",
  books: "material_books",
  accommodation: "accommodation",
  acc: "accommodation",
};

function getPriceFromMap(prices, currency) {
  if (!prices || !currency) return null;
  const code = String(currency).toUpperCase();
  if (prices[code] != null) return Number(prices[code]);
  const lower = code.toLowerCase();
  if (prices[lower] != null) return Number(prices[lower]);
  return null;
}

export function normalizePioneersFreeFor(value) {
  if (value === null || value === undefined || value === "") return null;
  const key = String(value).toLowerCase().trim();
  return FREE_FOR_ALIASES[key] || key;
}

/** One-time material_books or weekly Materials Fee (often mandatory_weekly). */
export function isMaterialBooksFee(fee) {
  if (!fee) return false;
  if (fee.key === "material_books" || fee.materialWaiver) return true;
  const haystack = `${fee.label || ""} ${fee.ar_label || ""} ${fee.key || ""}`;
  return /material|books|مواد|كتب/i.test(haystack);
}

function getPioneersUnitAmount(tier, currency) {
  return getPriceFromMap(tier.discount_amount_prices, currency)
    ?? Number(tier.discount_amount ?? 0);
}

function getAddonPrice(service, currency) {
  return getPriceFromMap(service.price_prices, currency)
    ?? Number(service.price ?? 0);
}

/**
 * All pioneers tiers the user qualifies for at the selected week count.
 * Repeatable cash tiers: discount_amount × floor(selectedWeeks / tier.weeks)
 * Non-repeatable cash tiers: discount_amount once when qualified
 * Free tiers: unlock when selectedWeeks >= tier.weeks
 */
export function resolveQualifyingPioneersDiscounts(weeks, tiers = [], currency) {
  const selectedWeeks = Math.max(1, Number(weeks) || 1);

  return (tiers || [])
    .filter((tier) => selectedWeeks >= Number(tier.weeks))
    .map((tier) => {
      const tierWeeks = Math.max(1, Number(tier.weeks));
      const isRepeatable = Boolean(tier.is_repeatable);
      const multiplier = isRepeatable
        ? Math.floor(selectedWeeks / tierWeeks)
        : 1;
      const freeFor = normalizePioneersFreeFor(tier.discount_full_for);

      if (freeFor) {
        return {
          id: tier.id,
          code: tier.code,
          name: tier.name,
          ar_name: tier.ar_name,
          type: "free_item",
          freeFor,
          tierWeeks,
          multiplier: 1,
          unitAmount: 0,
          total: 0,
          linked_addon_code: tier.linked_addon_code || null,
        };
      }

      const unitAmount = getPioneersUnitAmount(tier, currency);
      return {
        id: tier.id,
        code: tier.code,
        name: tier.name,
        ar_name: tier.ar_name,
        type: "cash",
        tierWeeks,
        multiplier,
        unitAmount,
        total: unitAmount * multiplier,
        is_repeatable: isRepeatable,
        linked_addon_code: tier.linked_addon_code || null,
      };
    });
}

export function applyOptionalAddons({
  selectedWeeks,
  currency,
  optionalAddonServices = [],
  selectedAddonCodes = [],
  qualifyingTiers = [],
}) {
  const normalizedSelected = (selectedAddonCodes || []).map((code) => String(code).toLowerCase().trim());
  const coveredAddonCodes = new Map();

  for (const tier of qualifyingTiers) {
    const linked = tier.linked_addon_code;
    if (linked) {
      coveredAddonCodes.set(String(linked).toLowerCase(), tier);
    }
  }

  const lines = [];
  let addonsSubtotal = 0;

  for (const service of optionalAddonServices || []) {
    const code = String(service.code || "").toLowerCase().trim();
    if (!code) continue;

    const listPrice = getAddonPrice(service, currency);
    const isCovered = coveredAddonCodes.has(code);
    const isSelected = normalizedSelected.includes(code);
    const chargedAmount = !isCovered && isSelected ? listPrice : 0;

    if (chargedAmount > 0) {
      addonsSubtotal += chargedAmount;
    }

    lines.push({
      key: `addon_${code}`,
      code,
      id: service.id,
      label: service.name,
      ar_label: service.ar_name,
      listPrice,
      chargedAmount,
      selected: isSelected || isCovered,
      includedByTier: isCovered,
      tierWeeks: isCovered ? Number(coveredAddonCodes.get(code)?.tierWeeks || 0) : null,
    });
  }

  return { lines, addonsSubtotal };
}

export function resolveNextPioneersTier(weeks, tiers = []) {
  const selectedWeeks = Math.max(1, Number(weeks) || 1);
  let upcoming = null;

  for (const tier of tiers || []) {
    const minWeeks = Number(tier.weeks);
    if (selectedWeeks >= minWeeks) continue;
    if (!upcoming || minWeeks < Number(upcoming.weeks)) {
      upcoming = tier;
    }
  }

  if (!upcoming) return null;

  return {
    id: upcoming.id,
    code: upcoming.code,
    name: upcoming.name,
    ar_name: upcoming.ar_name,
    weeks: Number(upcoming.weeks),
    weeks_needed: Math.max(0, Number(upcoming.weeks) - selectedWeeks),
  };
}

/** All pioneers tiers the user has not yet reached at the selected week count. */
export function resolveUpcomingPioneersTiers(weeks, tiers = []) {
  const selectedWeeks = Math.max(1, Number(weeks) || 1);

  return (tiers || [])
    .filter((tier) => selectedWeeks < Number(tier.weeks))
    .sort((a, b) => Number(a.weeks) - Number(b.weeks))
    .map((tier) => ({
      id: tier.id,
      code: tier.code,
      name: tier.name,
      ar_name: tier.ar_name,
      weeks: Number(tier.weeks),
      weeks_needed: Math.max(0, Number(tier.weeks) - selectedWeeks),
      discount_full_for: tier.discount_full_for || null,
      linked_addon_code: tier.linked_addon_code || null,
      is_free_waiver: Boolean(tier.discount_full_for),
    }));
}

export function applyPioneersBenefits({
  selectedWeeks,
  pioneersDiscounts,
  currency,
  pickupTotal,
  insuranceTotal,
  insuranceLines,
  accTotal,
  oneTimeFees,
  optionalAddonServices,
  selectedAddonCodes,
}) {
  const qualifying = resolveQualifyingPioneersDiscounts(selectedWeeks, pioneersDiscounts, currency);
  const waivedKeys = new Set();
  const cashLines = [];
  const freeLines = [];
  let cashTotal = 0;

  for (const tier of qualifying) {
    if (tier.type === "free_item") {
      waivedKeys.add(tier.freeFor);
      freeLines.push({
        key: `pioneers_free_${tier.id}`,
        id: tier.id,
        label: tier.name,
        ar_label: tier.ar_name,
        freeFor: tier.freeFor,
        tierWeeks: tier.tierWeeks,
        type: "free_item",
      });
      continue;
    }

    if (tier.total > 0) {
      cashLines.push({
        key: `pioneers_cash_${tier.id}`,
        id: tier.id,
        code: tier.code,
        label: tier.name,
        ar_label: tier.ar_name,
        type: "cash",
        tierWeeks: tier.tierWeeks,
        multiplier: tier.multiplier,
        unitAmount: tier.unitAmount,
        total: tier.total,
      });
      cashTotal += tier.total;
    }
  }

  const pickupWaived = waivedKeys.has("pickup");
  // Transportation (bus_transfer) is a flat cash benefit like SIM — keep it when pickup is free.

  const adjustedOneTimeFees = (oneTimeFees || []).map((fee) => {
    if (fee.key === "registration" && waivedKeys.has("registration")) {
      return { ...fee, originalTotal: fee.total, total: 0, waived: true };
    }
    if (waivedKeys.has("material_books") && isMaterialBooksFee(fee)) {
      return {
        ...fee,
        originalTotal: fee.total,
        total: 0,
        waived: true,
        materialWaiver: true,
      };
    }
    return fee;
  });

  const adjustedInsuranceLines = (insuranceLines || []).map((line) => (
    waivedKeys.has("insurance")
      ? { ...line, originalTotal: line.total, total: 0, waived: true }
      : line
  ));

  const addons = applyOptionalAddons({
    selectedWeeks,
    currency,
    optionalAddonServices,
    selectedAddonCodes,
    qualifyingTiers: qualifying,
  });

  return {
    qualifying,
    cashLines,
    freeLines,
    cashTotal,
    waivedKeys,
    adjustedPickupTotal: waivedKeys.has("pickup") ? 0 : pickupTotal,
    pickupWaived: waivedKeys.has("pickup"),
    pickupOriginalTotal: pickupTotal,
    adjustedInsuranceTotal: waivedKeys.has("insurance") ? 0 : insuranceTotal,
    adjustedInsuranceLines,
    adjustedAccTotal: waivedKeys.has("accommodation") ? 0 : accTotal,
    accWaived: waivedKeys.has("accommodation"),
    accOriginalTotal: accTotal,
    adjustedOneTimeFees,
    addonLines: addons.lines,
    addonsSubtotal: addons.addonsSubtotal,
    nextPioneersTier: resolveNextPioneersTier(selectedWeeks, pioneersDiscounts),
  };
}

export function pickWeekTier(tiers = [], weeks = 12) {
  const selectedWeeks = Math.max(1, Number(weeks) || 1);
  let match = null;

  for (const tier of tiers || []) {
    const from = Number(tier.weeks_from) || 0;
    const to = tier.weeks_to == null || tier.weeks_to === "" ? null : Number(tier.weeks_to);
    if (selectedWeeks < from) continue;
    if (to != null && selectedWeeks > to) continue;
    if (!match || from >= (Number(match.weeks_from) || 0)) {
      match = tier;
    }
  }

  return match;
}

export function resolvePromotionFromEntry(entry, baseAmount, weeks = 12) {
  if (!entry) {
    return { amount: 0, percent: 0, type: null, value: 0 };
  }

  const type = String(entry.discount_type || "percentage").toLowerCase() === "flat" ? "flat" : "percentage";
  const tiers = Array.isArray(entry.tiers) ? entry.tiers : [];

  if (tiers.length > 0) {
    const tier = pickWeekTier(tiers, weeks);
    if (!tier) {
      return { amount: 0, percent: 0, type, value: 0 };
    }
    const value = Number(tier.value) || 0;
    if (value <= 0 || !(baseAmount > 0)) {
      return { amount: 0, percent: type === "percentage" ? value : 0, type, value };
    }
    const amount =
      type === "flat"
        ? Math.min(value, baseAmount)
        : baseAmount * (value / 100);
    return {
      amount,
      percent: type === "percentage" ? value : 0,
      type,
      value,
    };
  }

  const percent = Number(entry.discount_percentage ?? entry.value ?? 0) || 0;
  return {
    amount: percent > 0 && baseAmount > 0 ? baseAmount * (percent / 100) : 0,
    percent,
    type: "percentage",
    value: percent,
  };
}

export function resolveCoursePromotionPercent(selectedCourseId, discounts = [], selectedCourse = null, weeks = 12) {
  const coursePromos = (discounts || []).filter(
    (entry) =>
      !entry.course_id ||
      Number(entry.course_id) === Number(selectedCourseId) ||
      entry.branch_id ||
      (Array.isArray(entry.tiers) && entry.tiers.length > 0),
  );

  if (coursePromos.length > 0) {
    const resolved = coursePromos.map((entry) => resolvePromotionFromEntry(entry, 100, weeks));
    const percentBased = resolved.filter((item) => item.type === "percentage");
    if (percentBased.length > 0) {
      return Math.max(...percentBased.map((item) => item.percent || 0));
    }
    // Flat-only promos: expose 0 percent (amount handled separately when available)
    return 0;
  }

  return Number(selectedCourse?.discount_percent ?? selectedCourse?.promotion_percentage ?? 0) || 0;
}

export function resolveCoursePromotion(selectedCourseId, discounts = [], selectedCourse = null, weeks = 12, courseTotal = 0) {
  const coursePromos = (discounts || []).filter(
    (entry) =>
      !entry.course_id ||
      Number(entry.course_id) === Number(selectedCourseId) ||
      entry.branch_id ||
      (Array.isArray(entry.tiers) && entry.tiers.length > 0),
  );

  if (coursePromos.length > 0) {
    let best = { amount: 0, percent: 0, type: null, value: 0 };
    for (const entry of coursePromos) {
      const resolved = resolvePromotionFromEntry(entry, courseTotal, weeks);
      if (resolved.amount >= best.amount) {
        best = resolved;
      }
    }
    return best;
  }

  const percent = Number(selectedCourse?.discount_percent ?? selectedCourse?.promotion_percentage ?? 0) || 0;
  return {
    amount: percent > 0 && courseTotal > 0 ? courseTotal * (percent / 100) : 0,
    percent,
    type: percent > 0 ? "percentage" : null,
    value: percent,
  };
}

export function resolveAccommodationPromotion(accommodationId, accommodations = [], weeks = 12, accTotal = 0) {
  if (!accommodationId) {
    return { amount: 0, percent: 0, type: null, value: 0 };
  }

  const acc = (accommodations || []).find((item) => Number(item.id) === Number(accommodationId));
  const promo = acc?.promotion || acc?.promotions?.[0] || null;
  if (!promo) {
    return { amount: 0, percent: 0, type: null, value: 0 };
  }

  return resolvePromotionFromEntry(promo, accTotal, weeks);
}

/**
 * Weekly card display for accommodation options (discounted weekly + percent badge).
 * @returns {{ weekly: number, discWeekly: number|null, percent: number }}
 */
export function resolveAccommodationCardWeeklyPricing(accommodation, weeks = 12, weeklyFee = 0) {
  const selectedWeeks = Math.max(1, Number(weeks) || 1);
  const weekly = Number(weeklyFee) || 0;
  if (!accommodation || weekly <= 0) {
    return { weekly, discWeekly: null, percent: 0 };
  }

  const promo = resolvePromotionFromEntry(
    accommodation.promotion || accommodation.promotions?.[0] || null,
    weekly * selectedWeeks,
    selectedWeeks,
  );

  if (!(promo.amount > 0)) {
    return { weekly, discWeekly: null, percent: Number(promo.percent) || 0 };
  }

  const discWeekly = Math.max(0, Math.round((weekly - promo.amount / selectedWeeks) * 100) / 100);
  return {
    weekly,
    discWeekly: discWeekly < weekly ? discWeekly : null,
    percent: Number(promo.percent) || 0,
  };
}

export function buildPioneersPopupMessage(qualifying, loc, formatAmount) {
  if (!qualifying?.length) return "";

  const parts = qualifying.map((tier) => {
    const name = loc(tier.name, tier.ar_name);
    if (tier.type === "free_item") {
      return name;
    }
    if (tier.total > 0) {
      return `${name} (${formatAmount(tier.total)})`;
    }
    return name;
  });

  return parts.join(" + ");
}

export function parseAddonCodesParam(value) {
  if (value === null || value === undefined || value === "") return [];
  return String(value)
    .split(",")
    .map((code) => code.trim().toLowerCase())
    .filter(Boolean);
}

/** Weeks still needed before a linked-addon or fee-waiver tier applies. */
export function getWeeksUntilTierFree(selectedWeeks, { linkedAddonCode, freeFor, pioneersDiscounts = [] } = {}) {
  const current = Math.max(1, Number(selectedWeeks) || 1);
  let minWeeks = null;

  for (const tier of pioneersDiscounts || []) {
    let matches = false;

    if (linkedAddonCode) {
      const linked = String(tier.linked_addon_code || "").toLowerCase();
      matches = linked !== "" && linked === String(linkedAddonCode).toLowerCase();
    } else if (freeFor) {
      matches = normalizePioneersFreeFor(tier.discount_full_for) === freeFor;
    }

    if (!matches) continue;

    const tierWeeks = Number(tier.weeks);
    if (!Number.isFinite(tierWeeks)) continue;
    if (minWeeks === null || tierWeeks < minWeeks) {
      minWeeks = tierWeeks;
    }
  }

  if (minWeeks === null || current >= minWeeks) return null;

  return minWeeks - current;
}

/** Cash discount from Transportation / bus_transfer tier (flat benefit, not tied to pickup). */
export function getBusTransferDiscount(selectedWeeks, pioneersDiscounts = [], currency) {
  const qualifying = resolveQualifyingPioneersDiscounts(selectedWeeks, pioneersDiscounts, currency);
  const busTier = qualifying.find((tier) => tier.code === "bus_transfer" && tier.type === "cash");
  return busTier?.total ?? 0;
}

/** Show all qualifying cash/free tiers (Transportation stays visible with free pickup). */
export function filterPioneersQualifyingForDisplay(qualifying = []) {
  return qualifying;
}

export function formatAddonCodesParam(codes = []) {
  return (codes || []).map((code) => String(code).trim().toLowerCase()).filter(Boolean).join(",");
}
