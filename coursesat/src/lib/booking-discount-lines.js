function cloneLine(line) {
  return { ...line };
}

const FREE_PICKUP_MIN_WEEKS = 20;
const FREE_MATERIAL_MIN_WEEKS = 12;

function findMaterialBooksFeeAmount(booking, pricing) {
  const feeLines = Array.isArray(booking?.fee_lines) ? booking.fee_lines : [];
  const materialFees = feeLines.filter(
    (line) => line.key === "material_books"
      || line.materialWaiver
      || /material|books|مواد|كتب/i.test(String(line.label || "")),
  );
  const fromLines = materialFees.reduce((sum, line) => sum + Number(line.amount || 0), 0);
  if (fromLines > 0) {
    return fromLines;
  }

  const oneTimeFees = Array.isArray(pricing?.oneTimeFees) ? pricing.oneTimeFees : [];
  return oneTimeFees.reduce((sum, fee) => {
    const isMaterial = fee.key === "material_books"
      || fee.materialWaiver
      || /material|books|مواد|كتب/i.test(String(fee.label || ""));
    if (!isMaterial) return sum;
    const amount = fee.waived
      ? Number(fee.originalTotal ?? fee.total ?? 0)
      : Number(fee.total ?? 0);
    return sum + (amount > 0 ? amount : 0);
  }, 0);
}

function hasMaterialBooksWaiverLine(lines) {
  return lines.some((line) => {
    if (line.freeFor === "material_books") return true;
    const key = String(line.key || "");
    const label = String(line.label || "");
    return key.includes("material") || /material.*free|free.*material|رسوم المواد مجاناً|مواد مجاناً/i.test(label);
  });
}

function appendMaterialBooksWaiverLine(lines, booking, pricing) {
  const materialFeeAmount = findMaterialBooksFeeAmount(booking, pricing);
  if (materialFeeAmount <= 0) return;

  const waiverFromPricing = (pricing.pioneersWaiverLines || []).find(
    (line) => line.freeFor === "material_books" && Number(line.total) > 0,
  );
  const materialFreeLine = (pricing.pioneersFreeLines || []).find(
    (line) => line.freeFor === "material_books",
  );
  const oneTimeFee = (pricing.oneTimeFees || []).find(
    (fee) => fee.key === "material_books"
      || fee.materialWaiver
      || /material|books|مواد|كتب/i.test(String(fee.label || "")),
  );
  const weeks = Number(booking?.weeks ?? pricing?.weeks ?? booking?.selection?.weeks ?? 0);
  const qualifiesByWeeks = weeks >= FREE_MATERIAL_MIN_WEEKS;
  const materialWaived = Boolean(
    oneTimeFee?.waived
    || materialFreeLine
    || qualifiesByWeeks,
  );

  if (!materialWaived) return;

  const waiverAmount = Number(
    waiverFromPricing?.total
    ?? (oneTimeFee?.waived ? oneTimeFee.originalTotal : null)
    ?? materialFeeAmount,
  );

  if (waiverAmount <= 0) return;

  lines.push({
    key: "pioneers_waiver_material_books",
    label: waiverFromPricing?.label || materialFreeLine?.label || "Free Material Fees",
    ar_label: waiverFromPricing?.ar_label || materialFreeLine?.ar_label || "رسوم المواد مجاناً",
    amount: -1 * waiverAmount,
    freeFor: "material_books",
  });
}

function findPickupFeeAmount(booking) {
  const feeLines = Array.isArray(booking?.fee_lines) ? booking.fee_lines : [];
  const pickupFee = feeLines.find((line) => line.key === "pickup");
  if (pickupFee?.amount > 0) {
    return Number(pickupFee.amount);
  }

  const pricing = booking?.pricing || {};
  if (pricing.pickupOriginalTotal > 0) {
    return Number(pricing.pickupOriginalTotal);
  }

  if (booking?.pickup?.total > 0) {
    return Number(booking.pickup.total);
  }

  return 0;
}

function hasPickupWaiverLine(lines) {
  return lines.some((line) => {
    if (line.freeFor === "pickup") return true;
    const key = String(line.key || "");
    const label = String(line.label || "");
    return key.includes("pickup") || /pickup|airport/i.test(label);
  });
}

function hasAccommodationWaiverLine(lines) {
  return lines.some((line) => {
    if (line.freeFor === "accommodation") return true;
    const key = String(line.key || "");
    return key.includes("accommodation");
  });
}

function appendPickupWaiverLine(lines, booking, pricing) {
  const pickupFeeAmount = findPickupFeeAmount(booking);
  if (pickupFeeAmount <= 0) return;

  const waiverFromPricing = (pricing.pioneersWaiverLines || []).find(
    (line) => line.freeFor === "pickup" && Number(line.total) > 0,
  );
  const pickupFreeLine = (pricing.pioneersFreeLines || []).find(
    (line) => line.freeFor === "pickup",
  );
  const weeks = Number(booking?.weeks ?? pricing?.weeks ?? booking?.selection?.weeks ?? 0);
  const qualifiesByWeeks = weeks >= FREE_PICKUP_MIN_WEEKS;
  const pickupWaived = Boolean(
    pricing.pickupWaived
    || booking?.pickup?.waived
    || pickupFreeLine
    || qualifiesByWeeks,
  );

  if (!pickupWaived) return;

  const waiverAmount = Number(
    waiverFromPricing?.total
    ?? (pricing.pickupWaived || booking?.pickup?.waived ? pricing.pickupOriginalTotal : null)
    ?? pickupFeeAmount,
  );

  if (waiverAmount <= 0) return;

  lines.push({
    key: "pioneers_waiver_pickup",
    label: waiverFromPricing?.label || pickupFreeLine?.label || "Free Airport Pickup",
    ar_label: waiverFromPricing?.ar_label || pickupFreeLine?.ar_label || "استقبال المطار مجاناً",
    amount: -1 * waiverAmount,
    freeFor: "pickup",
  });
}

function appendAccommodationWaiverLine(lines, booking, pricing) {
  const accFee = (booking?.fee_lines || []).find((line) => line.key === "accommodation");
  const accOriginal = Number(
    pricing.accOriginalTotal
    ?? (pricing.accWaived ? accFee?.amount : 0)
    ?? booking?.accommodation?.total
    ?? 0,
  );

  if (accOriginal <= 0) return;

  const waiverFromPricing = (pricing.pioneersWaiverLines || []).find(
    (line) => line.freeFor === "accommodation" && Number(line.total) > 0,
  );
  const accFreeLine = (pricing.pioneersFreeLines || []).find(
    (line) => line.freeFor === "accommodation",
  );
  const accWaived = Boolean(pricing.accWaived || accFreeLine);

  if (!accWaived) return;

  const waiverAmount = Number(waiverFromPricing?.total ?? accOriginal);
  if (waiverAmount <= 0) return;

  lines.push({
    key: "pioneers_waiver_accommodation",
    label: waiverFromPricing?.label || accFreeLine?.label || "Free Accommodation",
    ar_label: waiverFromPricing?.ar_label || accFreeLine?.ar_label || "سكن مجاني",
    amount: -1 * waiverAmount,
    freeFor: "accommodation",
  });
}

function withTotalDiscountSummary(lines) {
  if (lines.length <= 1) {
    return lines;
  }

  const totalDiscount = lines.reduce(
    (sum, line) => sum + Math.abs(Number(line.amount) || 0),
    0,
  );

  if (totalDiscount <= 0) {
    return lines;
  }

  return [
    ...lines,
    {
      key: "total_discount",
      label: "Total Discount",
      ar_label: "اجمالي الخصم",
      amount: -1 * totalDiscount,
      is_summary: true,
    },
  ];
}

/** Ensures Pioneers fee waivers (e.g. free airport pickup) appear in discount lines. */
export function enrichBookingDiscountLines(booking) {
  if (!booking) return [];

  const existing = Array.isArray(booking.discount_lines) ? booking.discount_lines : [];
  const lines = existing.filter((line) => !line.is_summary).map(cloneLine);
  const pricing = booking.pricing || {};

  if (!hasPickupWaiverLine(lines)) {
    appendPickupWaiverLine(lines, booking, pricing);
  }

  if (!hasMaterialBooksWaiverLine(lines)) {
    appendMaterialBooksWaiverLine(lines, booking, pricing);
  }

  if (!hasAccommodationWaiverLine(lines)) {
    appendAccommodationWaiverLine(lines, booking, pricing);
  }

  return withTotalDiscountSummary(lines);
}

export function enrichBookingDetail(detail) {
  if (!detail) return detail;

  const discount_lines = enrichBookingDiscountLines(detail);
  const total_discount = discount_lines
    .filter((line) => !line.is_summary)
    .reduce((sum, line) => sum + Math.abs(Number(line.amount) || 0), 0);

  return {
    ...detail,
    discount_lines,
    total_discount: total_discount > 0 ? total_discount : detail.total_discount,
  };
}
