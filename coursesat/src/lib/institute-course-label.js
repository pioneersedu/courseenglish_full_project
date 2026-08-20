export function getInstituteCourseTypeLabel(item, isArabic) {
  if (!item) return null;

  const arType = item.course_type_ar ?? item.course_type_ar_name;
  const enType = item.course_type;

  return isArabic ? (arType || enType || null) : (enType || arType || null);
}

export function getInstituteCourseNameLabel(item, isArabic) {
  if (!item) return null;

  const arName = item.course_ar_name ?? item.ar_name;
  const enName = item.course_name ?? item.name;

  return isArabic ? (arName || enName || null) : (enName || arName || null);
}

/** Listing cards: course type/category only (localized). */
export function formatInstituteCourseTypeBadgeLabel(item, isArabic) {
  return (
    getInstituteCourseTypeLabel(item, isArabic)
    || (isArabic ? "دورة لغة انجليزية عامة" : "General English course")
  );
}

/** Details page cards: "{course type} - {course name}" (localized). */
export function formatInstituteCourseDetailLabel(item, isArabic) {
  const type = getInstituteCourseTypeLabel(item, isArabic);
  const name = getInstituteCourseNameLabel(item, isArabic);
  const fallback = isArabic ? "الإنجليزية العامة" : "General English";

  if (type && name) {
    return `${type} - ${name}`;
  }

  return type || name || fallback;
}

/** Price/booking summaries: course name only (localized). */
export function formatInstituteCourseSummaryLabel(item, isArabic) {
  const name = getInstituteCourseNameLabel(item, isArabic);
  const fallback = isArabic ? "الإنجليزية العامة" : "General English";

  return name || fallback;
}

/** Booking review: "{course name}-{course type}" in the active app language only. */
export function formatInstituteCourseReviewLabel(item, isArabic) {
  const name = getInstituteCourseNameLabel(item, isArabic);
  const type = getInstituteCourseTypeLabel(item, isArabic);
  const fallbackName = isArabic ? "الإنجليزية العامة" : "General English";

  const namePart = name || fallbackName;
  if (!type) return namePart;

  const typePart = isArabic ? type : type.toLowerCase();
  return `${namePart}-${typePart}`;
}
