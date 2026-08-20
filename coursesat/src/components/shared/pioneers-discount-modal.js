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

export default function PioneersDiscountModal({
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
            className="fixed inset-0 z-[200] hidden items-center justify-center p-4 sm:flex"
            dir={direction}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discount-popup-title"
        >
            <button
                type="button"
                aria-label={p("close", "Continue")}
                className="absolute inset-0 bg-[#0f172a]/50 backdrop-blur-[2px]"
                onClick={onClose}
            />

            <div className="relative flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl animate-in fade-in duration-300">
                {/* Header */}
                <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0057B7] to-[#0ea5e9] px-5 pb-5 pt-5 text-white">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute end-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                    >
                        <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                    </button>

                    <div className="pe-10 text-start">
                        <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                            {weeks} {p("weeksBadge", isArabic ? "أسابيع" : "weeks")}
                        </span>
                        <h2 id="discount-popup-title" className="mt-3 text-xl font-bold leading-tight">
                            {p("title", "Your booking rewards")}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-white/90">
                            {p("subtitle", "Rewards based on your selected course length")}
                        </p>
                    </div>

                    <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-white/80">
                            <span>{p("progressLabel", "Reward progress")}</span>
                            <span dir="ltr">{progressPercent}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/20">
                            <div
                                className="h-full rounded-full bg-white transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-4 py-4">
                    {hasUnlocked && (
                        <section className="mb-5">
                            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#102233]">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                                    <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
                                </span>
                                <span className="text-start">{p("unlockedTitle", "Unlocked now")}</span>
                            </h3>
                            <div className="space-y-2">
                                {cashTiers.map((tier) => (
                                    <div
                                        key={`cash-${tier.id}`}
                                        className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3"
                                    >
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white">
                                            <FontAwesomeIcon icon={faGift} className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0 flex-1 text-start">
                                            <p className="text-sm font-semibold text-[#102233]">
                                                {loc(tier.name, tier.ar_name)}
                                            </p>
                                            {tier.multiplier > 1 && (
                                                <p className="text-xs text-slate-500">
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
                                            className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-sm font-bold text-emerald-700"
                                        />
                                    </div>
                                ))}

                                {freeTiers.map((tier) => {
                                    const icon = FREE_FOR_ICONS[tier.freeFor] || faGift;
                                    const waivedAmount = waivedAmountsByFreeFor[tier.freeFor];
                                    const showStruckAmount = waivedAmount > 0
                                        && (tier.freeFor === "pickup" || tier.freeFor === "material_books");

                                    return (
                                        <div
                                            key={`free-${tier.id}`}
                                            className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-3.5 py-3"
                                        >
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0057B7] text-white">
                                                <FontAwesomeIcon icon={icon} className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0 flex-1 text-start">
                                                <p className="text-sm font-semibold text-[#102233]">
                                                    {getFreeForLabel(tier.freeFor, t)}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {loc(tier.name, tier.ar_name)}
                                                </p>
                                            </div>
                                            {showStruckAmount ? (
                                                <PioneersModalWaivedAmount
                                                    value={waivedAmount}
                                                    currency={currency}
                                                    activeCurrency={activeCurrency}
                                                    className="shrink-0"
                                                />
                                            ) : (
                                                <span className="shrink-0 rounded-full bg-[#0057B7]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0057B7]">
                                                    {p("freeBadge", "Free")}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {!hasUnlocked && (
                        <div className="mb-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                            <FontAwesomeIcon icon={faStar} className="mb-2 h-5 w-5 text-[#0057B7]" />
                            <p className="text-sm font-medium text-[#102233]">
                                {p("unlockedEmpty", "Increase your course length to start unlocking rewards")}
                            </p>
                        </div>
                    )}

                    {hasUpcoming && (
                        <section>
                            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#102233]">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                                    <FontAwesomeIcon icon={faLock} className="h-3 w-3" />
                                </span>
                                <span className="text-start">{p("upcomingTitle", "Unlock more")}</span>
                            </h3>
                            <div className="space-y-3">
                                {upcomingGroups.map(({ weeksNeeded, tiers: groupTiers }) => (
                                    <div
                                        key={`upcoming-${weeksNeeded}`}
                                        className="rounded-2xl border border-amber-100 bg-amber-50/50 px-3.5 py-3"
                                    >
                                        <p className="text-start text-xs font-semibold text-amber-700">
                                            {formatWeeksHintText(
                                                p("upcomingHint", "Add {count} {unit} to unlock"),
                                                weeksNeeded,
                                                isArabic,
                                            )}
                                        </p>
                                        <ul className="mt-2 space-y-1.5">
                                            {groupTiers.map((tier) => (
                                                <li
                                                    key={`up-${tier.id}`}
                                                    className="flex items-center gap-2 text-start text-sm text-[#102233]"
                                                >
                                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                                                    <span className="font-medium">{loc(tier.name, tier.ar_name)}</span>
                                                    <span className="text-xs text-slate-400">
                                                        ({tier.weeks} {p("weeksBadge", "weeks")})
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
                        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-3 text-center">
                            <p className="text-sm font-semibold text-emerald-700">
                                {p("allUnlocked", "You unlocked all available rewards!")}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-2xl bg-[#0057B7] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#004494]"
                    >
                        {p("close", "Continue")}
                    </button>
                </div>
            </div>
        </div>
    );
}
