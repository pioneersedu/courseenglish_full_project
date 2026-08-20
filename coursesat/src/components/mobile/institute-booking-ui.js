"use client";

import Link from "next/link";
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheckCircle, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { CurrencyAmount } from "@/components/shared/currency-amount";
import { CurrencyIcon, formatPriceAmount } from "@/lib/format-currency";
import { formatInstituteCourseReviewLabel } from "@/lib/institute-course-label";
import { formatAccommodationSummaryLabel } from "@/lib/institute-accommodation-label";

export function Price({ value, currency, activeCurrency, className = "", size = "md", muted = false, accent = null }) {
    if (value === null || value === undefined) return null;

    const iconClassName = size === "lg" ? "h-[18px] w-[18px]" : size === "sm" ? "h-3.5 w-3.5" : "h-[14px] w-[14px]";
    const textClass = size === "lg" ? "text-[20px] font-bold" : size === "sm" ? "text-[14px]" : "text-[14px] font-medium";
    const accentClass = accent === "green" ? "text-[#10B981]" : accent === "blue" ? "text-[#0057B7]" : "";

    return (
        <CurrencyAmount
            currency={currency}
            amount={value}
            activeCurrency={activeCurrency}
            currencyAfter={false}
            iconAccent={accent || null}
            className={`inline-flex items-center gap-0.5 tabular-nums ${textClass} ${accentClass} ${className}`}
            iconClassName={iconClassName}
            muted={muted}
        />
    );
}

export function ComparePrice({ value, currency, activeCurrency, size = "md", className = "", accent = null }) {
    if (value === null || value === undefined) return null;

    const formatted = formatPriceAmount(value);
    if (formatted == null) return null;

    const iconClass = size === "lg" ? "h-[18px] w-[18px]" : size === "sm" ? "h-3.5 w-3.5" : "h-[14px] w-[14px]";
    const textClass = size === "lg" ? "text-[20px] font-medium" : size === "sm" ? "text-[14px] font-medium" : "text-[14px] font-medium";
    const isRed = accent === "red";
    const colorClass = isRed ? "text-red-500" : "text-[#94A3B8]";
    const strikeClass = isRed ? "after:bg-red-500" : "after:bg-[#94A3B8]";

    return (
        <span
            className={`relative inline-flex items-center gap-0.5 tabular-nums leading-none ${colorClass} after:pointer-events-none after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-translate-y-1/2 ${strikeClass} after:content-[''] ${textClass} ${className}`}
        >
            <CurrencyIcon
                currency={currency}
                activeCurrency={activeCurrency}
                variant="dark"
                accent={isRed ? "red" : null}
                className={`${iconClass} shrink-0${isRed ? "" : " opacity-70"}`}
            />
            <span>{formatted}</span>
        </span>
    );
}

export function formatWeeksHintText(template, count, isArabic = false) {
    const n = Number(count) || 0;
    const unit = isArabic ? (n === 1 ? "أسبوع" : "أسابيع") : (n === 1 ? "week" : "weeks");
    return String(template || "Select {count} more {unit} to get free")
        .replace("{count}", String(n))
        .replace("{unit}", unit);
}

export function optionSelectRowClass(isArabic, gap = "gap-3") {
    return `flex items-start ${gap}${isArabic ? "" : " flex-row-reverse"}`;
}

export function SelectionCheckIcon({ selected, className = "", size = "md" }) {
    const sizeClass = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-5 w-5" : "h-6 w-6";

    return (
        <img loading="lazy" decoding="async"
            src={selected ? "/assets/icons/selected-blue.svg" : "/assets/icons/selected-null.svg"}
            alt=""
            aria-hidden="true"
            className={`shrink-0 ${sizeClass} ${className}`}
        />
    );
}

export function selectionCardBorderClass(isSelected, variant = "mobile") {
    if (variant === "desktop") {
        return isSelected ? "border-[#0057B7]" : "border-gray-100 hover:border-gray-200";
    }

    return isSelected ? "border-[#0B5DB6] ring-1 ring-[#0B5DB6]/20" : "border-[#DCE6F1]";
}

export function PriceHintRow({ isArabic, hint, children, className = "" }) {
    return (
        <div
            className={`flex w-full flex-wrap items-center gap-x-2 gap-y-1 ${isArabic ? "justify-end" : "justify-start"} ${className}`}
            dir="ltr"
        >
            {isArabic && hint}
            {children}
            {!isArabic && hint}
        </div>
    );
}

export function PickupPriceBlock({
    price,
    currency,
    activeCurrency,
    pickupWaived = false,
    busTransferDiscount = 0,
    weeksUntilPickupFree = 0,
    l,
    isArabic = false,
    size = "sm",
    hintClassName = "text-[11px] font-medium leading-snug text-[#64748B]",
}) {
    if (price == null) return null;

    const hintText = weeksUntilPickupFree > 0
        ? formatWeeksHintText(l("weeksUntilPickupFree"), weeksUntilPickupFree, isArabic)
        : null;
    const hint = hintText ? (
        <span className={hintClassName} dir={isArabic ? "rtl" : "ltr"}>
            {hintText}
        </span>
    ) : null;

    const wrapRow = (children) => (
        <PriceHintRow isArabic={isArabic} hint={hint}>
            {children}
        </PriceHintRow>
    );

    if (pickupWaived) {
        return wrapRow(
            <>
                <ComparePrice value={price} currency={currency} activeCurrency={activeCurrency} size={size} />
                <span className="text-[13px] font-semibold text-emerald-600">
                    {l("freeWithDiscount") || "Free with discount"}
                </span>
            </>,
        );
    }

    const discount = Number(busTransferDiscount) || 0;

    if (discount > 0) {
        const discounted = Math.max(0, price - discount);
        return wrapRow(
            <>
                <ComparePrice value={price} currency={currency} activeCurrency={activeCurrency} size={size} />
                <Price value={discounted} currency={currency} activeCurrency={activeCurrency} size={size} />
            </>,
        );
    }

    return wrapRow(
        <Price value={price} currency={currency} activeCurrency={activeCurrency} size={size} />,
    );
}

/**
 * Collapsed by default: shows current pickup (or "no pickup") with a See all / Hide toggle.
 * Expanding reveals every airport option; choosing one collapses again.
 */
export function AirportPickupPicker({
    pickUps = [],
    selectedPickupId = null,
    onSelect,
    l,
    loc,
    isArabic = false,
    currency,
    activeCurrency,
    pickupWaived = false,
    busTransferDiscount = 0,
    weeksUntilPickupFree = 0,
    getPrice,
    variant = "mobile",
    sectionTitle = null,
}) {
    const [expanded, setExpanded] = useState(false);

    if (!pickUps.length) return null;

    const selectedPickup = pickUps.find((p) => Number(p.id) === Number(selectedPickupId)) || null;
    const summaryTitle = selectedPickup
        ? loc(selectedPickup.name || selectedPickup.route, selectedPickup.ar_name || selectedPickup.ar_route)
        : (l("noPickup") || l("without_pickup"));
    const summarySubtitle = selectedPickup ? null : (l("noPickupSub") || l("without_pickup_subtitle"));
    const summaryPrice = selectedPickup && getPrice ? getPrice(selectedPickup) : null;

    const seeAllLabel = l("seeAllPickups") || l("see_all") || (isArabic ? "عرض الكل" : "See all");
    const hideLabel = l("hidePickups") || (isArabic ? "إخفاء" : "Hide");

    const handleSelect = (id) => {
        onSelect?.(id);
        setExpanded(false);
    };

    const cardPad = variant === "desktop" ? "p-6" : "p-4";
    const cardRadius = variant === "desktop" ? "rounded-[15px]" : "rounded-2xl";
    const checkSize = variant === "desktop" ? "md" : "lg";
    const titleClass = "text-[16px] font-bold text-[#102233]";
    const selectIconPosition = isArabic ? "left-4" : "right-4";

    const renderOptionCard = ({
        key,
        selected,
        title,
        subtitle = null,
        price = null,
        onChange,
    }) => {
        if (variant === "desktop") {
            return (
                <label
                    key={key}
                    className={`relative block cursor-pointer overflow-hidden border-2 bg-white transition-all ${cardRadius} ${selectionCardBorderClass(selected, "desktop")}`}
                >
                    <div className={`absolute top-3 ${selectIconPosition}`}>
                        <SelectionCheckIcon selected={selected} />
                    </div>
                    <div className={cardPad}>
                        <div className={isArabic ? "text-right" : "text-left"}>
                            <div className={titleClass}>{title}</div>
                            {subtitle && (
                                <div className="mt-1 text-[14px] text-slate-500">{subtitle}</div>
                            )}
                            {price != null && (
                                <div className="mt-1 text-[15px] font-bold text-[#102233]">
                                    <PickupPriceBlock
                                        price={price}
                                        currency={currency}
                                        activeCurrency={activeCurrency}
                                        pickupWaived={pickupWaived}
                                        busTransferDiscount={busTransferDiscount}
                                        weeksUntilPickupFree={weeksUntilPickupFree}
                                        l={l}
                                        isArabic={isArabic}
                                        size="sm"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                    <input type="radio" name={`pickup-${variant}`} className="hidden" checked={selected} onChange={onChange} />
                </label>
            );
        }

        return (
            <label
                key={key}
                className={`block cursor-pointer border-2 bg-white shadow-sm transition ${cardRadius} ${cardPad} ${selectionCardBorderClass(selected, "mobile")}`}
            >
                <div className={`flex items-start gap-3 ${isArabic ? "flex-row-reverse" : ""}`}>
                    <SelectionCheckIcon selected={selected} size={checkSize} className="mt-0.5" />
                    <div className={`min-w-0 flex-1 ${isArabic ? "text-right" : "text-left"}`}>
                        <div className={titleClass}>{title}</div>
                        {subtitle && (
                            <div className="mt-0.5 text-[13px] text-slate-500">{subtitle}</div>
                        )}
                        {price != null && (
                            <div className="mt-0.5 text-[15px] font-bold text-[#102233]">
                                <PickupPriceBlock
                                    price={price}
                                    currency={currency}
                                    activeCurrency={activeCurrency}
                                    pickupWaived={pickupWaived}
                                    busTransferDiscount={busTransferDiscount}
                                    weeksUntilPickupFree={weeksUntilPickupFree}
                                    l={l}
                                    isArabic={isArabic}
                                    size="sm"
                                />
                            </div>
                        )}
                    </div>
                </div>
                <input type="radio" name={`pickup-${variant}`} className="hidden" checked={selected} onChange={onChange} />
            </label>
        );
    };

    return (
        <div className="space-y-3">
            {sectionTitle && (
                <h4 className="mb-1 font-bold text-[#102233] text-[15px]">{sectionTitle}</h4>
            )}

            {/* Summary — icon placement identical to course/accommodation cards (absolute top-3 + 16px edge) */}
            <div
                className={`relative block overflow-hidden border-2 bg-white transition ${cardRadius} ${selectionCardBorderClass(true, variant)} ${variant === "mobile" ? "shadow-sm" : ""}`}
            >
                {/* Checkmark — same as desktop course/accommodation */}
                <div
                    className="absolute top-3 z-10"
                    style={isArabic ? { left: 16 } : { right: 16 }}
                >
                    <img
                        src="/assets/icons/selected-blue.svg"
                        alt=""
                        aria-hidden="true"
                        className="h-6 w-6"
                        loading="lazy"
                        decoding="async"
                    />
                </div>
                {/* See all / Hide — same edge, directly under the checkmark */}
                <div
                    className="absolute z-10"
                    style={isArabic ? { left: 16, top: 44 } : { right: 16, top: 44 }}
                >
                    <button
                        type="button"
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-transparent px-2 py-0.5 text-[11px] font-medium leading-none text-[#0057B7] transition hover:bg-[#0057B7]/5"
                        aria-expanded={expanded}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setExpanded((prev) => !prev);
                        }}
                    >
                        <span>{expanded ? hideLabel : seeAllLabel}</span>
                        <FontAwesomeIcon
                            icon={faChevronDown}
                            className={`h-2 w-2 transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                    </button>
                </div>
                <div className={`${cardPad} ${isArabic ? "text-right" : "text-left"}`}>
                    <div className={titleClass}>{summaryTitle}</div>
                    {summarySubtitle && (
                        <div className={`mt-0.5 text-slate-500 ${variant === "desktop" ? "mt-1 text-[14px]" : "text-[13px]"}`}>
                            {summarySubtitle}
                        </div>
                    )}
                    {summaryPrice != null && (
                        <div className={`${variant === "desktop" ? "mt-1" : "mt-0.5"} text-[15px] font-bold text-[#102233]`}>
                            <PickupPriceBlock
                                price={summaryPrice}
                                currency={currency}
                                activeCurrency={activeCurrency}
                                pickupWaived={pickupWaived}
                                busTransferDiscount={busTransferDiscount}
                                weeksUntilPickupFree={weeksUntilPickupFree}
                                l={l}
                                isArabic={isArabic}
                                size="sm"
                            />
                        </div>
                    )}
                </div>
            </div>

            {expanded && (
                <div className={variant === "desktop" ? "space-y-4" : "space-y-3"}>
                    {renderOptionCard({
                        key: "no-pickup",
                        selected: !selectedPickupId,
                        title: l("noPickup") || l("without_pickup"),
                        subtitle: l("noPickupSub") || l("without_pickup_subtitle"),
                        onChange: () => handleSelect(null),
                    })}
                    {pickUps.map((pickup) => {
                        const price = getPrice ? getPrice(pickup) : null;
                        const isSelected = Number(selectedPickupId) === Number(pickup.id);
                        return renderOptionCard({
                            key: pickup.id,
                            selected: isSelected,
                            title: loc(pickup.name || pickup.route, pickup.ar_name || pickup.ar_route),
                            price,
                            onChange: () => handleSelect(pickup.id),
                        });
                    })}
                </div>
            )}
        </div>
    );
}

export function FooterPriceDisplay({ value, currency, activeCurrency, variant = "main" }) {
    const isCompare = variant === "compare";
    const formatted = formatPriceAmount(value);
    const iconClass = "h-[18px] w-[18px]";

    if (isCompare) {
        return (
            <span className="relative inline-flex items-center gap-0.5 text-[20px] font-medium leading-none tabular-nums text-[#94A3B8] after:pointer-events-none after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-translate-y-1/2 after:bg-[#94A3B8] after:content-['']">
                <CurrencyIcon
                    currency={currency}
                    activeCurrency={activeCurrency}
                    variant="dark"
                    className={`${iconClass} shrink-0 opacity-60`}
                />
                <span>{formatted}</span>
            </span>
        );
    }

    return (
        <CurrencyAmount
            currency={currency}
            amount={value}
            activeCurrency={activeCurrency}
            currencyAfter={false}
            iconClassName={iconClass}
            iconAccent="blue"
            className="inline-flex items-center gap-0.5 text-[20px] font-bold leading-none tabular-nums text-[#0057B7]"
        />
    );
}

export function SummaryRow({ label, children, className = "", isRtl }) {
    const labelEl = (
        <span className={`flex-1 font-normal text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
            {label}
        </span>
    );
    const priceEl = (
        <span className={`flex shrink-0 items-center gap-2 tabular-nums font-medium ${className}`}>
            {children}
        </span>
    );

    return (
        <div className="flex items-center justify-between gap-6" dir="ltr">
            {isRtl ? (
                <>
                    {priceEl}
                    {labelEl}
                </>
            ) : (
                <>
                    {labelEl}
                    {priceEl}
                </>
            )}
        </div>
    );
}

export function CardSectionHeader({ title, changeHref, changeLabel, isRtl }) {
    const changeBtn = (
        <Link
            href={changeHref}
            className="shrink-0 rounded border border-gray-100 bg-white px-3 py-1 text-[10px] font-medium text-slate-500 shadow-sm transition hover:bg-gray-50"
        >
            {changeLabel}
        </Link>
    );
    const titleEl = (
        <h4 className={`text-sm font-semibold text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
            {title}
        </h4>
    );

    return (
        <div className="mb-3 flex items-center justify-between gap-3" dir="ltr">
            {isRtl ? (
                <>
                    {changeBtn}
                    <div className="flex-1">{titleEl}</div>
                </>
            ) : (
                <>
                    <div className="flex-1">{titleEl}</div>
                    {changeBtn}
                </>
            )}
        </div>
    );
}

export function SummaryServiceRow({ isRtl, title, subtitle }) {
    const textBlock = (
        <div className={`flex-1 ${isRtl ? "text-right" : "text-left"}`}>
            <p className="text-sm font-medium text-[#102233]">{title}</p>
            {subtitle ? <p className="text-xs font-normal text-slate-500">{subtitle}</p> : null}
        </div>
    );
    const checkIcon = (
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[10px] text-gray-400">
            <FontAwesomeIcon icon={faCheckCircle} />
        </div>
    );

    return (
        <div className="flex w-full items-start gap-2" dir="ltr">
            {isRtl ? (
                <>
                    {textBlock}
                    {checkIcon}
                </>
            ) : (
                <>
                    {checkIcon}
                    {textBlock}
                </>
            )}
        </div>
    );
}

export function BookingBackLink({ href, label, isRtl }) {
    const icon = (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2F6]">
            <img loading="lazy" decoding="async"
                src="/assets/icons/arrow-left.svg"
                width={16}
                height={16}
                alt=""
                className={isRtl ? "rotate-180" : ""}
            />
        </span>
    );

    return (
        <div className={`mb-3 flex ${isRtl ? "justify-start" : "justify-end"}`}>
            <Link href={href} className="inline-flex items-center gap-2 text-[14px] font-medium text-[#475569]">
                {isRtl ? (
                    <>
                        {icon}
                        <span>{label}</span>
                    </>
                ) : (
                    <>
                        {icon}
                        <span>{label}</span>
                    </>
                )}
            </Link>
        </div>
    );
}

export function formatDisplayDate(date, isArabic) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "-";
    return date.toLocaleDateString(isArabic ? "ar-SA-u-nu-latn" : "en-GB", {
        timeZone: "Asia/Riyadh",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

export function accommodationFeatureLine(acc) {
    const list = Array.isArray(acc?.features)
        ? acc.features
        : typeof acc?.features === "string"
            ? acc.features.split(",")
            : [];
    const labels = list.map((item) => String(item).trim()).filter(Boolean);
    return labels.length ? labels.join(" - ") : null;
}

export function formatBookingSchoolTitleLine(school, isArabic) {
    if (!school) return "";

    const schoolEn = school.name || school.school_name || "";
    const schoolAr = school.ar_name || school.school_ar_name || schoolEn;
    const cityEn = school.city || school.city_name || school.location || "";
    const cityAr = school.city_ar || school.city_ar_name || cityEn;

    if (isArabic) {
        return [schoolAr, cityAr, schoolEn].filter(Boolean).join(" - ");
    }

    return [schoolEn, cityEn].filter(Boolean).join(" - ");
}

export function formatBookingSchoolSubtitleLine(school, isArabic) {
    if (!school) return "";

    const cityEn = school.city || school.city_name || "";
    const cityAr = school.city_ar || school.city_ar_name || cityEn;
    const countryEn = school.country || school.country_name || "";
    const countryAr = school.country_ar || school.country_ar_name || countryEn;

    if (isArabic) {
        const city = cityAr || cityEn;
        const country = countryAr || countryEn;
        return [city, country].filter(Boolean).join(" - ");
    }

    return [cityEn, countryEn].filter(Boolean).join(" - ");
}

export function SummaryDiscountPrice({ value, currency, activeCurrency, size = "sm", isRtl = false }) {
    const minus = <span className="text-[14px] font-medium">-</span>;
    const price = (
        <Price activeCurrency={activeCurrency} value={value} currency={currency} size={size} accent="green" />
    );

    return (
        <span className="inline-flex items-center gap-0.5 whitespace-nowrap text-[#10B981]" dir="ltr">
            {!isRtl && minus}
            {price}
            {isRtl && minus}
        </span>
    );
}

export function FreeWithDiscountNote({ l, className = "text-[#10B981] font-semibold" }) {
    return (
        <span className={className}>
            {" "}({l("freeWithPioneers") || l("freeWithDiscount") || "Free with discount"})
        </span>
    );
}

export function BookingSummaryTotalRow({
    label,
    sublabel,
    totalPrice,
    compareSubtotal,
    subtotal,
    totalDiscountAmount,
    currency,
    activeCurrency,
    isRtl,
}) {
    const priceBlock = (
        <div className={`flex flex-col ${isRtl ? "items-start" : "items-end"}`}>
            <div className={`flex items-center gap-2 ${isRtl ? "justify-start" : "justify-end"}`} dir="ltr">
                {isRtl ? (
                    <>
                        <FooterPriceDisplay
                            variant="main"
                            value={totalPrice}
                            currency={currency}
                            activeCurrency={activeCurrency}
                        />
                        {totalDiscountAmount > 0 && (
                            <FooterPriceDisplay
                                variant="compare"
                                value={compareSubtotal ?? subtotal}
                                currency={currency}
                                activeCurrency={activeCurrency}
                            />
                        )}
                    </>
                ) : (
                    <>
                        {totalDiscountAmount > 0 && (
                            <FooterPriceDisplay
                                variant="compare"
                                value={compareSubtotal ?? subtotal}
                                currency={currency}
                                activeCurrency={activeCurrency}
                            />
                        )}
                        <FooterPriceDisplay
                            variant="main"
                            value={totalPrice}
                            currency={currency}
                            activeCurrency={activeCurrency}
                        />
                    </>
                )}
            </div>
            {sublabel ? (
                <p className={`mt-1 text-[12px] leading-snug text-[#64748B] ${isRtl ? "text-left" : "text-right"}`}>
                    {sublabel}
                </p>
            ) : null}
        </div>
    );

    const labelEl = (
        <div className={`text-lg font-semibold text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
            {label}
        </div>
    );

    return (
        <div className="flex items-start justify-between gap-4" dir="ltr">
            {isRtl ? (
                <>
                    {priceBlock}
                    {labelEl}
                </>
            ) : (
                <>
                    {labelEl}
                    {priceBlock}
                </>
            )}
        </div>
    );
}

export function InstituteBookingPriceSummary({
    l,
    loc,
    isRtl,
    textAlign,
    currency,
    activeCurrency,
    selectedCourse,
    selectedAccommodation,
    selectedPickup,
    selection,
    pricing,
    appliedReferral,
    referralDiscountPercent,
    collapsible = false,
    defaultExpanded = false,
}) {
    const [expanded, setExpanded] = useState(defaultExpanded);
    const {
        courseTotal: coursePrice,
        accPrice,
        accOriginalTotal,
        accWaived,
        oneTimeFees,
        accSupplements,
        insuranceLines,
        supplementLines,
        pickupTotal: pickupPrice,
        pickupOriginalTotal,
        pickupWaived,
        pioneersCashLines,
        pioneersWaiverLines,
        pioneersWaiverTotal,
        pioneersCashTotal,
        addonLines = [],
        courseDiscountPercent: appliedCourseDiscountPercent,
        courseDiscountAmount,
        accommodationDiscountPercent,
        accommodationDiscountAmount,
        referralDiscountAmount,
        subtotal,
        compareSubtotal,
        total: totalPrice,
    } = pricing;

    const totalDiscountAmount = courseDiscountAmount
        + accommodationDiscountAmount
        + referralDiscountAmount
        + pricing.pioneersCashTotal
        + pioneersWaiverTotal;

    const isArabic = isRtl;
    const showLines = !collapsible || expanded;

    return (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            {collapsible ? (
                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className={`mb-4 flex w-full items-center justify-between gap-3 ${textAlign}`}
                    aria-expanded={expanded}
                >
                    <h3 className="text-base font-bold text-[#102233]">{l("priceSummary")}</h3>
                    <FontAwesomeIcon
                        icon={faChevronDown}
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                </button>
            ) : (
                <h3 className={`mb-4 text-base font-bold text-[#102233] ${textAlign}`}>{l("priceSummary")}</h3>
            )}

            {showLines ? (
            <div className="space-y-3 text-[14px] text-[#102233]">
                {selectedCourse && (
                    <SummaryRow
                        isRtl={isRtl}
                        label={`${formatInstituteCourseReviewLabel(selectedCourse, isRtl)} (${selection.weeks} ${l("weeks")})`}
                    >
                        <Price activeCurrency={activeCurrency} value={coursePrice} currency={currency} size="sm" />
                    </SummaryRow>
                )}

                {selectedAccommodation && (
                    <SummaryRow
                        isRtl={isRtl}
                        label={`${formatAccommodationSummaryLabel(selectedAccommodation, isArabic)} (${selection.weeks} ${l("weeks")})`}
                    >
                        {accWaived && accOriginalTotal > 0 && (
                            <span className="text-slate-400 line-through">
                                <Price activeCurrency={activeCurrency} value={accOriginalTotal} currency={currency} size="sm" muted />
                            </span>
                        )}
                        <Price
                            activeCurrency={activeCurrency}
                            value={(accommodationDiscountAmount > 0 && !accWaived) ? accOriginalTotal : accPrice}
                            currency={currency}
                            size="sm"
                        />
                    </SummaryRow>
                )}

                {oneTimeFees.map((fee) => (
                    <SummaryRow
                        key={fee.key}
                        isRtl={isRtl}
                        label={
                            <>
                                {fee.label}{fee.perWeek ? ` (${fee.weeks} ${l("weeks")})` : ""}
                                {fee.waived ? <FreeWithDiscountNote l={l} /> : null}
                            </>
                        }
                    >
                        <span className="flex items-center gap-2">
                            {fee.waived && Number(fee.originalTotal ?? fee.total) > 0 && (
                                <span className="text-slate-400 line-through">
                                    <Price activeCurrency={activeCurrency} value={fee.originalTotal ?? fee.total} currency={currency} size="sm" muted />
                                </span>
                            )}
                            {!fee.waived && (
                                <Price
                                    activeCurrency={activeCurrency}
                                    value={fee.total}
                                    currency={currency}
                                    size="sm"
                                    isRtl={isRtl}
                                />
                            )}
                        </span>
                    </SummaryRow>
                ))}

                {accSupplements.map((supp) => (
                    <SummaryRow
                        key={supp.key}
                        isRtl={isRtl}
                        label={`${supp.label}${supp.perWeek ? ` (${supp.weeks} ${l("weeks")})` : ""}`}
                    >
                        <Price activeCurrency={activeCurrency} value={supp.total} currency={currency} size="sm" />
                    </SummaryRow>
                ))}

                {selectedPickup && pickupOriginalTotal > 0 && (
                    <SummaryRow
                        isRtl={isRtl}
                        label={
                            <>
                                {loc(selectedPickup.name || selectedPickup.route, selectedPickup.ar_name || selectedPickup.ar_route)}
                                {pickupWaived ? <FreeWithDiscountNote l={l} /> : null}
                            </>
                        }
                    >
                        <span className="flex items-center gap-2">
                            {pickupWaived ? (
                                <span className="text-slate-400 line-through">
                                    <Price activeCurrency={activeCurrency} value={pickupOriginalTotal} currency={currency} size="sm" muted />
                                </span>
                            ) : (
                                <Price activeCurrency={activeCurrency} value={pickupOriginalTotal} currency={currency} size="sm" />
                            )}
                        </span>
                    </SummaryRow>
                )}

                {insuranceLines.map((line) => (
                    <SummaryRow
                        key={line.key}
                        isRtl={isRtl}
                        label={`${line.label}${line.perWeek ? ` (${line.weeks} ${l("weeks")})` : ""}${line.waived ? ` (${l("freeWithPioneers")})` : ""}`}
                    >
                        {line.waived && line.originalTotal > 0 && (
                            <span className="text-slate-400 line-through">
                                <Price activeCurrency={activeCurrency} value={line.originalTotal} currency={currency} size="sm" muted />
                            </span>
                        )}
                        <Price activeCurrency={activeCurrency} value={line.total} currency={currency} size="sm" />
                    </SummaryRow>
                ))}

                {supplementLines.map((line) => (
                    <SummaryRow key={line.key} isRtl={isRtl} label={loc(line.label, line.ar_label)}>
                        <Price activeCurrency={activeCurrency} value={line.total} currency={currency} size="sm" />
                    </SummaryRow>
                ))}

                {addonLines.filter((line) => line.chargedAmount > 0).map((line) => (
                    <SummaryRow key={line.key} isRtl={isRtl} label={loc(line.label, line.ar_label)}>
                        <Price activeCurrency={activeCurrency} value={line.chargedAmount} currency={currency} size="sm" />
                    </SummaryRow>
                ))}

                {courseDiscountAmount > 0 && (
                    <SummaryRow
                        isRtl={isRtl}
                        className="text-[#10B981]"
                        label={appliedCourseDiscountPercent > 0
                            ? `${l("courseDiscount")} (${appliedCourseDiscountPercent}%)`
                            : l("courseDiscount")}
                    >
                        <SummaryDiscountPrice
                            activeCurrency={activeCurrency}
                            value={courseDiscountAmount}
                            currency={currency}
                            size="sm"
                            isRtl={isRtl}
                        />
                    </SummaryRow>
                )}

                {accommodationDiscountAmount > 0 && !accWaived && (
                    <SummaryRow
                        isRtl={isRtl}
                        className="text-[#10B981]"
                        label={accommodationDiscountPercent > 0
                            ? `${l("accommodationDiscount")} (${accommodationDiscountPercent}%)`
                            : l("accommodationDiscount")}
                    >
                        <SummaryDiscountPrice
                            activeCurrency={activeCurrency}
                            value={accommodationDiscountAmount}
                            currency={currency}
                            size="sm"
                            isRtl={isRtl}
                        />
                    </SummaryRow>
                )}

                {referralDiscountAmount > 0 && (
                    <SummaryRow
                        isRtl={isRtl}
                        className="text-[#10B981]"
                        label={`${l("referralDiscount")} (${appliedReferral?.referrer_name}) (${referralDiscountPercent}%)`}
                    >
                        <SummaryDiscountPrice
                            activeCurrency={activeCurrency}
                            value={referralDiscountAmount}
                            currency={currency}
                            size="sm"
                            isRtl={isRtl}
                        />
                    </SummaryRow>
                )}

                {pioneersWaiverLines?.filter((line) => {
                    if (line.freeFor === "pickup" && pickupWaived) return false;
                    if (line.freeFor === "material_books") return false;
                    if (line.freeFor === "accommodation" && accWaived) return false;
                    return true;
                }).map((line) => (
                    <SummaryRow
                        key={line.key}
                        isRtl={isRtl}
                        className="text-[#10B981]"
                        label={loc(line.label, line.ar_label)}
                    >
                        <SummaryDiscountPrice
                            activeCurrency={activeCurrency}
                            value={line.total}
                            currency={currency}
                            size="sm"
                            isRtl={isRtl}
                        />
                    </SummaryRow>
                ))}

                {pioneersCashLines.map((line) => (
                    <SummaryRow
                        key={line.key}
                        isRtl={isRtl}
                        className="text-[#10B981]"
                        label={`${loc(line.label, line.ar_label)}${line.multiplier > 1 ? ` (${line.multiplier}x)` : ""}`}
                    >
                        <SummaryDiscountPrice
                            activeCurrency={activeCurrency}
                            value={line.total}
                            currency={currency}
                            size="sm"
                            isRtl={isRtl}
                        />
                    </SummaryRow>
                ))}
            </div>
            ) : null}

            <div className={`${showLines ? "mt-4 border-t border-gray-100 pt-4" : ""}`}>
                <BookingSummaryTotalRow
                    label={l("total")}
                    sublabel={l("totalInclude")}
                    totalPrice={totalPrice}
                    compareSubtotal={compareSubtotal}
                    subtotal={subtotal}
                    totalDiscountAmount={totalDiscountAmount}
                    currency={currency}
                    activeCurrency={activeCurrency}
                    isRtl={isRtl}
                />
            </div>
        </div>
    );
}
