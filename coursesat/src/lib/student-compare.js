import { formatCurrencyText, getCoursePrice } from "@/lib/format-currency";
import { formatHoursValue } from "@/lib/format";
import { buildInstituteBookingUrl } from "@/lib/institute-booking-url";

export const COMPARE_TYPE_LABELS = {
  language_courses: { en: "Language Course", ar: "دورة لغة" },
  online_courses: { en: "Online Course", ar: "دورة أونلاين" },
  summer_camps: { en: "Summer Camp", ar: "مخيم صيفي" },
  training_courses: { en: "Training Course", ar: "دورة تدريبية" },
};

export function getCompareTitle(course, isArabic) {
  return isArabic ? course?.ar_name || course?.name || "-" : course?.name || course?.ar_name || "-";
}

export function getCompareSchool(course, isArabic) {
  return isArabic
    ? course?.school_ar_name || course?.school_name || "-"
    : course?.school_name || course?.school_ar_name || "-";
}

export function getCompareCity(course, isArabic) {
  return isArabic ? course?.city_ar_name || course?.city_name || "-" : course?.city_name || course?.city_ar_name || "-";
}

export function getCompareCountry(course, isArabic) {
  return isArabic
    ? course?.country_ar_name || course?.country_name || "-"
    : course?.country_name || course?.country_ar_name || "-";
}

export function getCompareLocation(course, isArabic) {
  const country = getCompareCountry(course, isArabic);
  const city = getCompareCity(course, isArabic);
  if (country === "-" && city === "-") return "-";
  if (country === "-" || city === "-") return country !== "-" ? country : city;
  return isArabic ? `${country} ، ${city}` : `${city}, ${country}`;
}

export function getCompareCardTitle(course, isArabic) {
  const school = getCompareSchool(course, isArabic);
  const city = getCompareCity(course, isArabic);
  const nameEn = course?.name || "";
  const nameAr = course?.ar_name || "";

  if (isArabic) {
    return [school, city, nameEn].filter((part) => part && part !== "-").join(" - ");
  }
  return [school, city].filter((part) => part && part !== "-").join(" - ");
}

export function getCompareCurrency(course) {
  return course?.currency_code || course?.currency || "SAR";
}

export function getComparePerWeekPrice(item, selectedCurrency = "SAR") {
  const course = item?.course || {};
  const price = getCoursePrice(course, selectedCurrency, "new");
  if (price != null) return Number(price);
  return Number(course.price ?? 0);
}

export function getCompareTotalAmount(item, selectedCurrency = "SAR") {
  const course = item?.course || {};
  if (item?.course_type === "language_courses") {
    const perWeek = getComparePerWeekPrice(item, selectedCurrency);
    const weeks = Number(item.weeks) || 12;
    return perWeek * weeks;
  }
  const price = getCoursePrice(course, selectedCurrency, "new") ?? course.price;
  return Number(price ?? 0);
}

export function getCompareTotalPrice(item, language, selectedCurrency = "SAR") {
  const amount = getCompareTotalAmount(item, selectedCurrency);
  return formatCurrencyText(amount, selectedCurrency, language);
}

export function getCompareCourseType(course, item, language) {
  const isArabic = language === "ar";
  const fromCourse = isArabic
    ? course?.course_type_ar || course?.tag_ar_name || course?.tag_ar
    : course?.course_type || course?.tag || course?.tag_name;
  if (fromCourse) return fromCourse;
  return COMPARE_TYPE_LABELS[item?.course_type]?.[language] || item?.course_type || "-";
}

export function getComparePricePerWeek(item, language, selectedCurrency = "SAR") {
  const perWeek = getComparePerWeekPrice(item, selectedCurrency);
  if (!perWeek) return "-";
  return formatCurrencyText(perWeek, selectedCurrency, language);
}

export function getCompareLessonsPerWeek(course) {
  return course?.lessons_per_week || course?.lessons || "-";
}

export function getCompareStudyTime(course, isArabic) {
  const raw = course?.study_time || course?.hours_per_week || course?.hours;
  const formatted = formatHoursValue(raw);
  if (!formatted) return "-";
  return isArabic ? `${formatted} ساعة` : `${formatted} hours`;
}

export function getCompareRequiredLevel(course) {
  return course?.required_level || course?.level || "-";
}

export function getCompareRegistrationFee(item, language, selectedCurrency = "SAR") {
  const course = item?.course || {};
  const fee =
    course.registration_admin_prices?.[selectedCurrency] ??
    course[`registration_fee_${selectedCurrency.toLowerCase()}`] ??
    course.registration_fee ??
    0;
  if (!fee) return "-";
  return formatCurrencyText(Number(fee), selectedCurrency, language);
}

export function getCompareStudyDuration(item, isArabic) {
  const weeks = Number(item?.weeks) || 12;
  return isArabic ? `${weeks} أسبوع` : `${weeks} weeks`;
}

export function getCompareDetailUrl(item) {
  const course = item?.course || {};
  if (course.url) return course.url;
  if (item.course_type === "online_courses" && course.school_slug) {
    return `/online-courses/${course.school_slug}?course_id=${item.course_id}`;
  }
  if (course.school_slug) {
    const params = new URLSearchParams();
    params.set("course_id", String(item.course_id));
    if (item.weeks) params.set("weeks", String(item.weeks));
    return `/language-institutes/${course.school_slug}?${params.toString()}`;
  }
  return "#";
}

export function getCompareBookingUrl(item) {
  const course = item?.course || {};
  const slug = course.school_slug || course.slug;
  if (!slug || item.course_type !== "language_courses") {
    return getCompareDetailUrl(item);
  }
  return buildInstituteBookingUrl(slug, {
    courseId: item.course_id,
    weeks: item.weeks || 12,
    startDate: course.start_date || undefined,
  });
}

export function getCompareImage(course) {
  return course?.logo || course?.image || "/assets/hero.png";
}

export const COMPARE_MAX_SLOTS = 5;

export function buildCompareTableRows(t, language, selectedCurrency = "SAR") {
  const isArabic = language === "ar";
  const loc = (key, fallback = "") => t(`pages.student.compare.${key}`, fallback);

  return [
    {
      key: "course",
      label: loc("row_course", "Course"),
      value: (item) => getCompareTitle(item.course, isArabic),
    },
    {
      key: "type",
      label: loc("row_type", "Type"),
      value: (item) => getCompareCourseType(item.course, item, language),
    },
    {
      key: "location",
      label: loc("row_location", "Location"),
      value: (item) => getCompareLocation(item.course, isArabic),
    },
    {
      key: "price_per_week",
      label: loc("row_price_per_week", "Price / week"),
      isPrice: true,
      getAmount: (item) => getComparePerWeekPrice(item, selectedCurrency),
    },
    {
      key: "lessons",
      label: loc("row_lessons", "Lessons / Week"),
      value: (item) => getCompareLessonsPerWeek(item.course),
    },
    {
      key: "study_time",
      label: loc("row_study_time", "Study Time"),
      value: (item) => getCompareStudyTime(item.course, isArabic),
    },
    {
      key: "level",
      label: loc("row_level", "Required Level"),
      value: (item) => getCompareRequiredLevel(item.course),
    },
    {
      key: "duration",
      label: loc("row_study_duration", "Study Duration"),
      value: (item) => getCompareStudyDuration(item, isArabic),
    },
    {
      key: "total_cost",
      label: loc("row_total_cost", "Total"),
      isPrice: true,
      isTotal: true,
      getAmount: (item) => getCompareTotalAmount(item, selectedCurrency),
    },
  ];
}

export function buildCompareSlots(items, maxSlots = COMPARE_MAX_SLOTS) {
  const slots = [...items];
  while (slots.length < maxSlots) {
    slots.push(null);
  }
  return slots.slice(0, maxSlots);
}
