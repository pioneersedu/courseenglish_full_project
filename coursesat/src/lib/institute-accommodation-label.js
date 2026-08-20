export function getAccommodationTypeLabel(item, isArabic) {
  if (!item) return null;

  const arType = item.type_ar ?? item.accommodation_type_ar;
  const enType = item.type ?? item.accommodation_type;

  return isArabic ? (arType || enType || null) : (enType || arType || null);
}

export function getAccommodationNameLabel(item, isArabic) {
  if (!item) return null;

  const arName = item.ar_title ?? item.ar_name;
  const enName = item.title ?? item.name;

  return isArabic ? (arName || enName || null) : (enName || arName || null);
}

/** Selection cards: "{accommodation type} - {accommodation name}" (localized). */
export function formatAccommodationDetailLabel(item, isArabic) {
  const type = getAccommodationTypeLabel(item, isArabic);
  const name = getAccommodationNameLabel(item, isArabic);

  if (type && name) {
    return `${type} - ${name}`;
  }

  return type || name || null;
}

/** Price/booking summaries: accommodation name only (localized). */
export function formatAccommodationSummaryLabel(item, isArabic) {
  return getAccommodationNameLabel(item, isArabic) || null;
}
