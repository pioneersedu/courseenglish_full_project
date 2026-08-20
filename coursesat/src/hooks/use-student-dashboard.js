"use client";

import { useMemo } from "react";
import { faArrowRightArrowLeft, faCalendarDays, faClipboardCheck, faHeart } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useApi } from "@/lib/api";

export function useStudentDashboard() {
    const { direction, language, t } = useLocale();
    const isRtl = direction === "rtl";
    const isArabic = language === "ar";
    const loc = (key, fallback = "") => t(`pages.student.dashboard.${key}`, fallback);

    const { data: meData } = useApi("/courseenglish/student/me");
    const { data: bookingsData, loading: bookingsLoading } = useApi("/courseenglish/student/bookings");
    const { data: wishlistData } = useApi("/courseenglish/wishlist");
    const { data: compareData } = useApi("/courseenglish/compare");

    const wishlistCount = Array.isArray(wishlistData?.items) ? wishlistData.items.length : 0;
    const compareCount = Array.isArray(compareData?.items) ? compareData.items.length : 0;

    const user = meData?.data || {};
    const bookings = Array.isArray(bookingsData?.data) ? bookingsData.data : [];
    const recentBooking = bookings[0] || null;
    const firstName = (user?.name || "").trim().split(/\s+/)[0] || (isArabic ? "أحمد" : "Ahmed");

    const displayTitle = useMemo(() => {
        if (!recentBooking) return "-";
        if (isArabic) {
            const schoolAr =
                recentBooking?.school_ar_name ||
                recentBooking?.ar_school_name ||
                recentBooking?.ar_name ||
                recentBooking?.school_name;
            const cityAr =
                recentBooking?.city_ar_name ||
                recentBooking?.ar_city_name ||
                recentBooking?.city_name;
            const schoolEn = recentBooking?.school_name || recentBooking?.course_name || "-";
            return [schoolAr, cityAr, schoolEn].filter(Boolean).join(" - ");
        }
        return recentBooking?.school_name || recentBooking?.course_name || "-";
    }, [recentBooking, isArabic]);

    const stats = useMemo(() => {
        const confirmedCount = bookings.filter((b) =>
            ["confirmed", "approved"].includes(String(b?.status || "").toLowerCase()),
        ).length;
        const pendingCount = bookings.filter((b) => String(b?.status || "").toLowerCase() === "pending").length;

        return [
            { key: "confirmed", icon: faClipboardCheck, label: loc("confirmed", "Confirmed Bookings"), value: confirmedCount, href: "/student/bookings" },
            { key: "pending", icon: faCalendarDays, label: loc("pending", "Pending Bookings"), value: pendingCount, href: "/student/bookings" },
            { key: "compare", icon: faArrowRightArrowLeft, label: loc("compare", "Compare List"), value: compareCount, href: "/compare" },
            { key: "wishlist", icon: faHeart, label: loc("wishlist", "Saved Institutes"), value: wishlistCount, href: "/wishlist" },
        ];
    }, [bookings, compareCount, wishlistCount, loc]);

    return {
        direction,
        language,
        isRtl,
        isArabic,
        loc,
        bookingsLoading,
        recentBooking,
        firstName,
        displayTitle,
        stats,
    };
}
