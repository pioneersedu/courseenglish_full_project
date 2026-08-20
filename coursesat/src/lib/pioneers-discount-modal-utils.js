import {
    faGift,
    faPlaneArrival,
    faShieldAlt,
    faBookOpen,
    faPenToSquare,
    faBed,
} from "@fortawesome/free-solid-svg-icons";
import { ComparePrice, SummaryDiscountPrice } from "@/components/mobile/institute-booking-ui";

export const FREE_FOR_ICONS = {
    pickup: faPlaneArrival,
    insurance: faShieldAlt,
    material_books: faBookOpen,
    registration: faPenToSquare,
    accommodation: faBed,
};

export function getFreeForLabel(freeFor, t) {
    const key = `pages.institute_details.pioneersPopup.free_${freeFor}`;
    const fallbacks = {
        pickup: "Airport Pickup",
        insurance: "Insurance",
        material_books: "Material & Books",
        registration: "Registration Fee",
        accommodation: "Accommodation",
    };
    return t(key, fallbacks[freeFor] || freeFor);
}

export function buildWaivedAmountsByFreeFor(pioneersWaiverLines = []) {
    const map = {};

    for (const line of pioneersWaiverLines) {
        if (!line?.freeFor || !(Number(line.total) > 0)) continue;
        map[line.freeFor] = Number(line.total);
    }

    return map;
}

export function PioneersModalCashAmount({
    value,
    currency,
    activeCurrency,
    isArabic,
    size = "sm",
    className = "",
}) {
    return (
        <span className={className}>
            <SummaryDiscountPrice
                value={value}
                currency={currency}
                activeCurrency={activeCurrency}
                size={size}
                isRtl={isArabic}
            />
        </span>
    );
}

export function PioneersModalWaivedAmount({
    value,
    currency,
    activeCurrency,
    size = "sm",
    className = "",
}) {
    if (!(Number(value) > 0)) return null;

    return (
        <ComparePrice
            value={value}
            currency={currency}
            activeCurrency={activeCurrency}
            size={size}
            className={className}
        />
    );
}

export function groupUpcomingByWeeks(upcoming = []) {
    const groups = new Map();

    for (const tier of upcoming) {
        const key = tier.weeks_needed;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(tier);
    }

    return Array.from(groups.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([weeksNeeded, tiers]) => ({ weeksNeeded, tiers }));
}

export function usePioneersDiscountData({ qualifying = [], upcoming = [], weeks, pioneersWaiverLines = [] }) {
    const cashTiers = qualifying.filter((tier) => tier.type === "cash" && tier.total > 0);
    const freeTiers = qualifying.filter((tier) => tier.type === "free_item");
    const waivedAmountsByFreeFor = buildWaivedAmountsByFreeFor(pioneersWaiverLines);
    const totalCash = cashTiers.reduce((sum, tier) => sum + tier.total, 0);
    const upcomingGroups = groupUpcomingByWeeks(upcoming);
    const maxTierWeeks = (() => {
        const allWeeks = [
            ...qualifying.map((tier) => tier.tierWeeks || 0),
            ...upcoming.map((tier) => tier.weeks || 0),
        ].filter(Boolean);
        return allWeeks.length ? Math.max(...allWeeks) : Number(weeks) || 1;
    })();
    const progressPercent = Math.min(100, Math.round((Number(weeks) / maxTierWeeks) * 100));
    const hasUnlocked = qualifying.length > 0;
    const hasUpcoming = upcomingGroups.length > 0;

    return {
        cashTiers,
        freeTiers,
        waivedAmountsByFreeFor,
        totalCash,
        upcomingGroups,
        progressPercent,
        hasUnlocked,
        hasUpcoming,
    };
}
