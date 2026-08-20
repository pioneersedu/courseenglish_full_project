export function normalizeWishlistImageUrl(value) {
  if (!value || typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/")) return raw;
  if (raw.startsWith("assets/")) return `/${raw}`;
  return `/storage/${raw}`;
}

export function mapWishlistItem(item, getImageUrl) {
  const course = item?.course || {};
  if (!course?.id) return null;

  const pickImage = () => {
    const candidates = [course.image, course.logo, course.thumbnail, course.school_logo];
    for (const src of candidates) {
      const normalized = normalizeWishlistImageUrl(src);
      const url = normalized.startsWith("/storage/") ? getImageUrl(normalized) || normalized : normalized;
      if (url) return url;
    }
    return "/assets/hero.png";
  };

  return {
    item,
    institute: {
      ...course,
      id: course.id,
      slug: course.school_slug || course.slug || course.id,
      school_slug: course.school_slug || course.slug,
      school_name_en: course.school_name || course.name,
      school_name_ar: course.school_ar_name || course.ar_name,
      city_name: course.city_name || course.city,
      city_ar_name: course.city_ar_name || course.city_ar,
      country_en: course.country_name || course.country,
      country_ar: course.country_ar_name,
      flag: course.flag || course.country_flag,
      image: pickImage(),
      price_sar: course.price_sar ?? course.price_new_sar ?? course.price,
      price_gbp: course.price_gbp ?? course.price_new_gbp ?? course.price,
      price_new_sar: course.price_new_sar ?? course.price_sar,
      price_new_gbp: course.price_new_gbp ?? course.price_gbp,
      price_old_sar: course.price_old_sar ?? course.old_price_sar,
      price_old_gbp: course.price_old_gbp ?? course.old_price_gbp,
      old_price_sar: course.old_price_sar ?? course.price_old_sar,
      old_price_gbp: course.old_price_gbp ?? course.price_old_gbp,
      prices:
        course.prices ?? {
          new: {
            SAR: course.price_new_sar ?? course.price_sar ?? course.price,
            GBP: course.price_new_gbp ?? course.price_gbp ?? course.price,
          },
          old: {
            SAR: course.old_price_sar ?? course.price_old_sar ?? null,
            GBP: course.old_price_gbp ?? course.price_old_gbp ?? null,
          },
        },
      course_name: course.name,
      course_ar_name: course.ar_name || course.name,
      course_type: course.course_type || course.tag,
      course_type_ar: course.course_type_ar || course.tag_ar_name,
      tag: course.tag,
      tag_ar: course.tag_ar_name,
      rating: course.rating,
      level: course.level || course.required_level,
      lessons: course.lessons_per_week || course.lessons,
      hours: course.hours || course.hours_per_week || course.study_time,
      discount_percent: course.discount_percent,
      is_preferred: course.is_preferred,
      tags: course.tags,
    },
  };
}
