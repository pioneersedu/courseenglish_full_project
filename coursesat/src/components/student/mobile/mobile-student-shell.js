"use client";

import {
  faArrowLeft,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { usePathname, useRouter } from "next/navigation";

import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import { useLocale } from "@/components/providers/locale-provider";
import DashboardLanguageSwitcher from "@/components/shared/dashboard-language-switcher";

const PAGE_TITLES = {
  "/student/dashboard": "dashboard",
  "/student/profile": "profile",
  "/student/bookings": "bookings",
  "/student/wishlist": "wishlist",
  "/student/referrals": "referrals",
  "/student/referrals/join": "referrals",
};

function resolvePageTitle(pathname, loc, bookingsLoc) {
  if (pathname.startsWith("/student/bookings/details")) {
    return bookingsLoc("details_title", "Booking details");
  }
  if (pathname === "/student/bookings") return loc("bookings", "Bookings");
  const key = Object.entries(PAGE_TITLES).find(([href]) => pathname === href || pathname.startsWith(`${href}/`))?.[1];
  return key ? loc(key, key) : loc("dashboard", "Dashboard");
}

function resolveBackHref(pathname) {
  if (pathname.startsWith("/student/bookings/details")) return "/student/bookings";
  return "/student/account";
}

export default function MobileStudentShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.student.nav.${key}`, fallback);
  const bookingsLoc = (key, fallback = "") => t(`pages.student.bookings.${key}`, fallback);

  const isAccountHub = pathname === "/student/account" || pathname === "/student";
  const pageTitle = resolvePageTitle(pathname, loc, bookingsLoc);
  const backHref = resolveBackHref(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#EAF3FB] via-[#F3F7FB] to-[#F8FAFC]">
      {!isAccountHub && (
        <header className="bg-transparent px-4 pb-2 pt-4" dir={direction}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(backHref)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#102233] shadow-[0_2px_8px_rgba(16,34,51,0.08)]"
            >
              <FontAwesomeIcon icon={isRtl ? faArrowRight : faArrowLeft} className="text-sm" />
            </button>
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[#102233]">{pageTitle}</h1>
            <DashboardLanguageSwitcher />
          </div>
        </header>
      )}

      <main className={`flex-1 ${isAccountHub ? "" : "px-4 py-5"} pb-24`} dir={direction}>
        {children}
      </main>

      <MobileBottomNav portal="student" />
    </div>
  );
}
