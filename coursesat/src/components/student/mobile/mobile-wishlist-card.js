"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faStar } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import { getImageUrl } from "@/lib/api";
import { getCoursePrice, hasDiscountedCoursePrice } from "@/lib/format-currency";
import { CurrencyAmount } from "@/components/shared/currency-amount";
import { getInstituteCountryFlag, getInstituteCountryFlagFallback } from "@/lib/country-flags";

function stopCardNav(event) {
  event.preventDefault();
  event.stopPropagation();
}

function cleanPart(value) {
  return String(value ?? "")
    .replace(/\s*-\s*-\s*/g, " - ")
    .replace(/\s{2,}/g, " ")
    .replace(/^\s*-\s*|\s*-\s*$/g, "")
    .trim();
}

function stripCityFromSchoolName(school, city) {
  const s = cleanPart(school);
  const c = cleanPart(city);
  if (!s || !c) return s;
  const escaped = c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return cleanPart(
    s
      .replace(new RegExp(`\\s*-\\s*${escaped}$`, "i"), "")
      .replace(new RegExp(`^${escaped}\\s*-\\s*`, "i"), ""),
  );
}

function buildDetailUrl(institute) {
  const schoolSlug = institute.school_slug || institute.slug || institute.id;
  const queryParams = new URLSearchParams();
  queryParams.set("course_id", institute.id);
  return `/language-institutes/${schoolSlug}?${queryParams.toString()}`;
}

export default function MobileWishlistCard({ institute, onRemove }) {
  const { language, t } = useLocale();
  const { currency } = useCurrency();
  const isArabic = language === "ar";
  const cardCopy = t("pages.language_institutes", {})?.mobile?.card ?? {};

  const cityEn = institute.city_name || institute.city;
  const cityAr = institute.city_ar_name || institute.city_ar || cityEn;
  const schoolNameEn = stripCityFromSchoolName(institute.school_name_en || institute.name, cityEn);
  const schoolNameAr = stripCityFromSchoolName(institute.school_name_ar || institute.ar_name, cityAr);

  const name = isArabic
    ? schoolNameAr !== schoolNameEn
      ? [schoolNameAr, cleanPart(cityAr), cleanPart(schoolNameEn)].filter(Boolean).join(" - ")
      : [cleanPart(schoolNameAr), cleanPart(cityAr)].filter(Boolean).join(" - ")
    : [cleanPart(schoolNameEn), cleanPart(cityEn)].filter(Boolean).join(" - ");

  const courseType = isArabic
    ? institute.course_type_ar || institute.course_type || institute.tag_ar
    : institute.course_type || institute.tag || institute.course_type_ar;

  const location = isArabic
    ? institute.country_ar || institute.country_ar_name || institute.country_name
    : institute.country_en || institute.country_name || institute.country;

  const flagSrc = getInstituteCountryFlag(institute);
  const flagFallbackSrc = getInstituteCountryFlagFallback(institute);
  const priceValue = getCoursePrice(institute, currency, "new");
  const oldPriceValue = getCoursePrice(institute, currency, "old");
  const showOldPrice = hasDiscountedCoursePrice(institute, currency);
  const discountPercentage =
    oldPriceValue && priceValue && oldPriceValue > priceValue
      ? Math.round(((oldPriceValue - priceValue) / oldPriceValue) * 100)
      : (institute.discount_percent ?? 0);

  const isTopRated =
    institute.is_preferred || institute.tags?.includes("Top Rated") || institute.tags?.includes("top rated");

  const imageSrc = getImageUrl(institute.image || institute.logo) || "/assets/hero.png";
  const detailUrl = buildDetailUrl(institute);
  const rating = Math.round(Number(institute.rating || 5));
  const topRatedLabel = cardCopy.top_rated || (isArabic ? "أعلى تقييم" : "Top rated");
  const perWeekLabel = cardCopy.per_week || (isArabic ? "/ للاسبوع" : "/ week");
  const removeLabel = cardCopy.remove_wishlist || (isArabic ? "إزالة من المفضلة" : "Remove from wishlist");
  const generalEnglishLabel =
    cardCopy.general_english || (isArabic ? "دورة لغة انجليزية عامة" : "General English course");
  const percentOffLabel = (cardCopy.percent_off || (isArabic ? "خصم {percent}%" : "{percent}% OFF")).replace(
    "{percent}",
    String(discountPercentage),
  );

  const handleRemove = async (event) => {
    stopCardNav(event);
    await onRemove?.();
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-[#DCE6F1] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
      <Link href={detailUrl} className="block p-2">
        <div className="relative h-[183px] overflow-hidden rounded-xl bg-slate-100">
          <img
            src={imageSrc}
            alt={name}
            className="h-full w-full object-cover"
            loading="lazy" decoding="async"
            onError={(e) => {
              e.currentTarget.src = "/assets/hero.png";
            }}
          />

          <button
            type="button"
            className="absolute left-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#E6EEF7] bg-white shadow-[0_6px_14px_rgba(15,23,42,0.08)]"
            onClick={handleRemove}
            aria-label={removeLabel}
          >
            <FontAwesomeIcon icon={faHeart} className="h-[18px] w-[18px] text-[#E32636]" />
          </button>

          <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2" dir="ltr">
            {isTopRated ? (
              <span className="rounded-md bg-[#8F9BA6] px-3 py-1 text-[12px] font-normal text-white" dir={isArabic ? "rtl" : "ltr"}>
                {topRatedLabel}
              </span>
            ) : null}
            {discountPercentage > 0 ? (
              <span className="rounded-md bg-[#E32636] px-3 py-1 text-[12px] font-normal text-white" dir={isArabic ? "rtl" : "ltr"}>
                {percentOffLabel}
              </span>
            ) : null}
          </div>

          <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
            <span className="h-1.5 w-5 rounded-full bg-white" />
            <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
            <span className="h-1.5 w-1.5 rounded-full bg-white/50" />
          </div>
        </div>
      </Link>

      <Link href={detailUrl} className="block px-4 pb-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px] font-normal text-slate-600">
            {flagSrc ? (
              <img loading="lazy" decoding="async"
                src={flagSrc}
                alt=""
                className="h-6 w-auto object-cover"
                onError={(e) => {
                  if (flagFallbackSrc && e.currentTarget.src !== flagFallbackSrc) {
                    e.currentTarget.src = flagFallbackSrc;
                  }
                }}
              />
            ) : flagFallbackSrc ? (
              <img loading="lazy" decoding="async" src={flagFallbackSrc} alt="" className="h-6 w-auto object-cover" />
            ) : (
              <span className="text-lg leading-none">🌍</span>
            )}
            <span>{location || ""}</span>
          </div>
          <div className="flex gap-0.5 text-[#F59E0B]">
            {Array.from({ length: 5 }).map((_, i) => (
              <FontAwesomeIcon
                key={i}
                icon={faStar}
                className={`h-[18px] w-[18px] ${i < rating ? "" : "text-[#E2E8F0]"}`}
              />
            ))}
          </div>
        </div>

        <h3 className="mb-3 text-start text-base font-bold leading-snug text-slate-900">{name}</h3>

        <div className="mb-4 inline-flex rounded-xl bg-[#E8EDF3] px-3 py-1.5 text-sm font-normal text-slate-600">
          {courseType || generalEnglishLabel}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-lg font-bold text-slate-900">
            <CurrencyAmount currency={currency} amount={priceValue} />
          </span>
          <span className="text-sm font-normal text-slate-700">{perWeekLabel}</span>
          {showOldPrice ? (
            <span className="text-base text-slate-400 line-through">
              <CurrencyAmount currency={currency} amount={oldPriceValue} muted />
            </span>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
