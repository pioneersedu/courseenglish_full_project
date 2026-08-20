"use client";

import { useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faGift,
    faXmark,
    faCheck,
    faLock,
    faStar,
} from "@fortawesome/free-solid-svg-icons";
import { useLocale } from "@/components/providers/locale-provider";
import { formatWeeksHintText } from "@/components/mobile/institute-booking-ui";
import {
    FREE_FOR_ICONS,
    getFreeForLabel,
    PioneersModalCashAmount,
    PioneersModalWaivedAmount,
    usePioneersDiscountData,
} from "@/lib/pioneers-discount-modal-utils";

function SectionHeading({ icon, iconWrapClass, children }) {
    return (
        <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#102233]">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${iconWrapClass}`}>
                <FontAwesomeIcon icon={icon} className="h-2.5 w-2.5" />
            </span>
            <span className="text-start">{children}</span>
        </h3>
    );
}

function CashRewardRow({ tier, loc, currency, activeCurrency, isArabic }) {
    return (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-2.5 py-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-white">
                <FontAwesomeIcon icon={faGift} className="h-3 w-3" />
            </div>

            <div className="min-w-0 flex-1 text-start">
                <p className="text-[12px] font-semibold leading-tight text-[#102233]">
                    {loc(tier.name, tier.ar_name)}
                </p>
                {tier.multiplier > 1 && (
                    <p className="mt-0.5 text-[10px] leading-tight text-slate-500">
                        {loc(
                            `${tier.multiplier}× (${tier.tierWeeks} weeks each)`,
                            `${tier.multiplier}× (كل ${tier.tierWeeks} أسابيع)`,
                        )}
                    </p>
                )}
            </div>

            <PioneersModalCashAmount
                value={tier.total}
                currency={currency}
                activeCurrency={activeCurrency}
                isArabic={isArabic}
                size="sm"
                className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[12px] font-bold text-emerald-700"
            />
        </div>
    );
}

function FreeRewardRow({ tier, loc, t, p, currency, activeCurrency, waivedAmount }) {
    const icon = FREE_FOR_ICONS[tier.freeFor] || faGift;
    const showStruckAmount = waivedAmount > 0
        && (tier.freeFor === "pickup" || tier.freeFor === "material_books");

    return (
        <div className="flex items-center gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-2.5 py-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0057B7] text-white">
                <FontAwesomeIcon icon={icon} className="h-3 w-3" />
            </div>

            <div className="min-w-0 flex-1 text-start">
                <p className="text-[12px] font-semibold leading-tight text-[#102233]">
                    {getFreeForLabel(tier.freeFor, t)}
                </p>
                <p className="mt-0.5 text-[10px] leading-tight text-slate-500">
                    {loc(tier.name, tier.ar_name)}
                </p>
            </div>

            {showStruckAmount ? (
                <PioneersModalWaivedAmount
                    value={waivedAmount}
                    currency={currency}
                    activeCurrency={activeCurrency}
                    size="sm"
                    className="shrink-0"
                />
            ) : (
                <span className="shrink-0 rounded-full bg-[#0057B7]/10 px-2 py-0.5 text-[10px] font-bold text-[#0057B7]">
                    {p("freeBadge", "Free")}
                </span>
            )}
        </div>
    );
}

export default function MobilePioneersDiscountModal({
    open,
    onClose,
    qualifying = [],
    upcoming = [],
    weeks,
    currency,
    activeCurrency,
    pioneersWaiverLines = [],
}) {
    const { language, direction, t } = useLocale();
    const isArabic = language === "ar";
    const loc = (en, ar) => ((isArabic && ar) ? ar : en);
    const p = (key, fallback) => t(`pages.institute_details.pioneersPopup.${key}`, fallback);

    const {
        cashTiers,
        freeTiers,
        upcomingGroups,
        progressPercent,
        hasUnlocked,
        hasUpcoming,
        waivedAmountsByFreeFor,
    } = usePioneersDiscountData({ qualifying, upcoming, weeks, pioneersWaiverLines });

    useEffect(() => {
        if (!open) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[200] flex flex-col justify-end sm:hidden"
            dir={direction}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-discount-popup-title"
        >
            <button
                type="button"
                aria-label={p("close", "Continue")}
                className="absolute inset-0 bg-[#0f172a]/55 backdrop-blur-[1px]"
                onClick={onClose}
            />

            <div className="relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[18px] bg-white shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-300">
                <div className="flex shrink-0 justify-center bg-white pt-1.5 pb-0.5">
                    <span className="h-0.5 w-8 rounded-full bg-slate-300" aria-hidden="true" />
                </div>

                {/* Header */}
                <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0057B7] to-[#0ea5e9] px-3 pb-3 pt-0 text-white">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute end-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition active:bg-white/25"
                    >
                        <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" />
                    </button>

                    <div className="pe-9 text-start">
                        <span className="inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                            {weeks} {p("weeksBadge", isArabic ? "أسابيع" : "weeks")}
                        </span>
                        <h2 id="mobile-discount-popup-title" className="mt-1 text-[16px] font-bold leading-tight">
                            {p("title", "Your booking rewards")}
                        </h2>
                        <p className="mt-0.5 text-[11px] leading-snug text-white/90">
                            {p("subtitle", "Rewards based on your selected course length")}
                        </p>
                    </div>

                    <div className="mt-2">
                        <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-white/85">
                            <span>{p("progressLabel", "Reward progress")}</span>
                            <span dir="ltr">{progressPercent}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
                            <div
                                className="h-full rounded-full bg-white transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-2.5">
                    {hasUnlocked && (
                        <section className="mb-3">
                            <SectionHeading
                                icon={faCheck}
                                iconWrapClass="bg-emerald-100 text-emerald-600"
                            >
                                {p("unlockedTitle", "Unlocked now")}
                            </SectionHeading>

                            <div className="space-y-1.5">
                                {cashTiers.map((tier) => (
                                    <CashRewardRow
                                        key={`cash-${tier.id}`}
                                        tier={tier}
                                        loc={loc}
                                        currency={currency}
                                        activeCurrency={activeCurrency}
                                        isArabic={isArabic}
                                    />
                                ))}

                                {freeTiers.map((tier) => (
                                    <FreeRewardRow
                                        key={`free-${tier.id}`}
                                        tier={tier}
                                        loc={loc}
                                        t={t}
                                        p={p}
                                        currency={currency}
                                        activeCurrency={activeCurrency}
                                        waivedAmount={waivedAmountsByFreeFor[tier.freeFor]}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {!hasUnlocked && (
                        <div className="mb-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-center">
                            <FontAwesomeIcon icon={faStar} className="mb-1 h-4 w-4 text-[#0057B7]" />
                            <p className="text-xs font-medium text-[#102233]">
                                {p("unlockedEmpty", "Increase your course length to start unlocking rewards")}
                            </p>
                        </div>
                    )}

                    {hasUpcoming && (
                        <section>
                            <SectionHeading
                                icon={faLock}
                                iconWrapClass="bg-amber-100 text-amber-600"
                            >
                                {p("upcomingTitle", "Unlock more")}
                            </SectionHeading>

                            <div className="space-y-1.5">
                                {upcomingGroups.map(({ weeksNeeded, tiers: groupTiers }) => (
                                    <div
                                        key={`upcoming-${weeksNeeded}`}
                                        className="rounded-xl border border-amber-100 bg-amber-50/60 px-2.5 py-2"
                                    >
                                        <p className="text-start text-[10px] font-semibold text-amber-700">
                                            {formatWeeksHintText(
                                                p("upcomingHint", "Add {count} {unit} to unlock"),
                                                weeksNeeded,
                                                isArabic,
                                            )}
                                        </p>
                                        <ul className="mt-1 space-y-0.5">
                                            {groupTiers.map((tier) => (
                                                <li
                                                    key={`up-${tier.id}`}
                                                    className="flex items-start gap-1.5 text-start text-[11px] leading-snug text-[#102233]"
                                                >
                                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="font-medium">{loc(tier.name, tier.ar_name)}</span>
                                                        <span className="ms-1 text-[10px] text-slate-400">
                                                            ({tier.weeks} {p("weeksBadge", "weeks")})
                                                        </span>
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {!hasUpcoming && hasUnlocked && (
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-center">
                            <p className="text-xs font-semibold text-emerald-700">
                                {p("allUnlocked", "You unlocked all available rewards!")}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 border-t border-slate-100 bg-white px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-xl bg-[#0057B7] py-2.5 text-[13px] font-bold text-white shadow-sm transition active:bg-[#004494]"
                    >
                        {p("close", "Continue")}
                    </button>
                </div>
            </div>
        </div>
    );
}
