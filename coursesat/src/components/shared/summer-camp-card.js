"use client";

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationDot, faUser } from "@fortawesome/free-solid-svg-icons";
import { getImageUrl } from "@/lib/api";
import { getCoursePrice } from "@/lib/format-currency";
import { CurrencyAmount } from "@/components/shared/currency-amount";
import { useCourseEnglishInteractions } from "@/lib/interactions";

const TOKENS = {
  border: "#E4EDF8",
};

export function mapSummerCamp(camp, isArabic) {
  return {
    id: camp.id,
    title: isArabic
      ? camp.ar_title || camp.ar_name || camp.title || camp.name
      : camp.title || camp.name || camp.ar_title,
    slug: camp.slug,
    campSlug: camp.camp_slug,
    city: isArabic ? camp.city_ar_name || camp.city : camp.city || camp.city_ar_name,
    country: isArabic ? camp.country_ar_name || camp.country : camp.country || camp.country_ar_name,
    ageRange: camp.age_range,
    description: isArabic
      ? camp.ar_description || camp.description || ""
      : camp.description || camp.ar_description || "",
    prices: camp.prices,
    price_from_gbp: camp.price_from_gbp,
    price_from_sar: camp.price_from_sar,
    price_gbp: camp.price_gbp,
    price_sar: camp.price_sar,
    image: getImageUrl(camp.image) || "/assets/hero.png",
    url: camp.url,
  };
}

export function summerCampHref(program) {
  return program.url || (program.slug ? `/summer-programs/${program.slug}` : undefined);
}

export default function SummerCampCard({
  program,
  currency = "SAR",
  isArabic = false,
  href,
  t,
  className = "",
  style,
}) {
  const { isInWishlist, isInCompare, toggleWishlist, toggleCompare } = useCourseEnglishInteractions();
  const interactionType = "summer_camps";
  const inWishlist = isInWishlist(interactionType, program.id);
  const inCompare = isInCompare(interactionType, program.id);
  const priceFromValue = getCoursePrice(program, currency, "from");

  const ageText = String(program.ageRange ?? "").trim();
  const hasAgeUnit = /(year|years|سنة|سنوات|عام|أعوام)/i.test(ageText);
  const ageWithUnit = ageText
    ? hasAgeUnit
      ? ageText
      : `${ageText} ${isArabic ? "سنة" : "years"}`
    : "";

  const CardTag = href ? Link : "article";
  const cardProps = href ? { href } : {};

  return (
    <CardTag
      {...cardProps}
      className={`rounded-[24px] bg-white overflow-hidden transition duration-300 hover:shadow-lg block ${className}`}
      style={{ ...style, border: `1px solid ${TOKENS.border}` }}
    >
      <div className="relative m-3 overflow-hidden rounded-[22px] bg-[#E7F0FB] sm:m-4 sm:rounded-[20px]">
        <div className="relative w-full pb-[75%] overflow-hidden rounded-[22px] sm:rounded-[20px]">
          <img
            src={program.image}
            alt={program.title}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy" decoding="async"
          />
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleWishlist(interactionType, program.id);
          }}
          className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-slate-700 shadow-md transition hover:scale-110 sm:left-4 sm:top-4"
        >
          <Image
            src={inWishlist ? "/assets/icons/heart-fill-black.svg" : "/assets/icons/heart-regular-black.svg"}
            alt="Wishlist"
            width={18}
            height={18}
            className="h-[18px] w-[18px]"
          />
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleCompare(interactionType, program.id);
          }}
          className="absolute left-3 top-14 grid h-9 w-9 place-items-center rounded-full bg-white text-slate-700 shadow-md transition hover:scale-110 sm:left-4 sm:top-15"
        >
          <Image
            src={inCompare ? "/assets/icons/selected-blue.svg" : "/assets/icons/compare.svg"}
            alt="Compare"
            width={18}
            height={18}
            className="h-[18px] w-[18px]"
          />
        </button>
      </div>

      <div className="px-5 pb-5 text-start sm:px-6">
        <h3 className="text-[17px] font-bold leading-snug text-slate-900 sm:text-[18px]">{program.title}</h3>

        <div className="mt-2 flex items-center gap-2 text-[13px] text-slate-600">
          <FontAwesomeIcon icon={faLocationDot} className="text-[#1F63AE]" />
          <span>
            {program.city}, {program.country}
          </span>
        </div>

        {ageWithUnit ? (
          <div className="mt-1 flex items-center gap-2 text-[13px] text-slate-600">
            <FontAwesomeIcon icon={faUser} className="text-[#1F63AE]" />
            <span>{ageWithUnit}</span>
          </div>
        ) : null}

        {program.description ? (
          <p className="mt-3 line-clamp-2 text-[14px] leading-6 text-slate-500 min-h-[48px]">
            {program.description}
          </p>
        ) : null}

        <div className="mt-4 flex items-center gap-1 text-[14px] text-slate-700">
          <span className="font-medium text-slate-500">{isArabic ? "ابتداءً من " : "From "}</span>
          <CurrencyAmount
            currency={currency}
            amount={priceFromValue}
            className="inline-flex items-center font-bold text-slate-900"
            iconClassName="h-4 w-4"
          />
          <span className="font-medium text-slate-500">
            {t("pages.homepage.partners_offers.per_week", "/ week")}
          </span>
        </div>
      </div>
    </CardTag>
  );
}
