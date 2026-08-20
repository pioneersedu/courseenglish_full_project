"use client";

import {
  faArrowRightArrowLeft,
  faBookmark,
  faChevronLeft,
  faChevronRight,
  faGrip,
  faHandHoldingDollar,
  faHeart,
  faRightFromBracket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import DashboardLanguageSwitcher from "@/components/shared/dashboard-language-switcher";
import { useDashboardLogout } from "@/hooks/use-dashboard-logout";
import { useStudentReferralProgram } from "@/hooks/use-student-referral-program";

const PERSONAL_MENU = [
  { href: "/student/dashboard", icon: faGrip, key: "dashboard" },
  { href: "/student/profile", icon: faUser, key: "profile" },
  { href: "/student/bookings", icon: faBookmark, key: "bookings" },
  { href: "/wishlist", icon: faHeart, key: "wishlist" },
  { href: "/compare", icon: faArrowRightArrowLeft, key: "compare" },
];

const REFERRAL_MENU = [
  { href: "/student/referrals", icon: faHandHoldingDollar, key: "referrals" },
];

function NavLink({ item, isActive, loc }) {
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-4 rounded-2xl px-4 py-2.5 text-md font-medium transition ${
        isActive(item.href)
          ? "bg-[#1277BE] text-white"
          : "text-[#122333] hover:bg-slate-50"
      }`}
    >
      <FontAwesomeIcon
        icon={item.icon}
        className={`text-[18px] ${isActive(item.href) ? "text-white" : "text-[#1277BE]"}`}
      />
      <span>{loc(item.key, item.key)}</span>
    </Link>
  );
}

export default function StudentDesktopShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const logout = useDashboardLogout();
  const { joined } = useStudentReferralProgram();
  const loc = (key, fallback = "") => t(`pages.student.nav.${key}`, fallback);

  const isActive = (href) => {
    if (href === "/student/dashboard") return pathname === "/student/dashboard";
    if (href === "/student/referrals/join") {
      return pathname === "/student/referrals/join";
    }
    return pathname?.startsWith(href);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F4F7]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between px-10 py-4" dir="ltr">
          <Link href="/" className="flex shrink-0 items-center">
            <Image
              src="/assets/logo/logo.png"
              alt="Course English"
              width={160}
              height={56}
              className="h-14 w-auto object-contain"
              unoptimized
            />
          </Link>

          <div className="flex items-center gap-3">
            <DashboardLanguageSwitcher />
            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#E8F1F8] px-4 py-2.5 text-sm font-medium text-[#102233]"
              dir={direction}
            >
              <FontAwesomeIcon icon={isRtl ? faChevronRight : faChevronLeft} className="text-sm" />
              {loc("back_to_site", "Back to site")}
            </button>
          </div>
        </div>
      </header>

      <main
        className="mx-auto grid w-full max-w-[1700px] flex-1 grid-cols-[290px_minmax(0,1fr)] gap-10 px-10 py-8"
        dir={direction}
      >
        <aside dir={isRtl ? "rtl" : "ltr"}>
          <div className="sticky top-6 space-y-4">
            <div className="rounded-3xl border border-slate-300 bg-white p-3.5">
              <nav className="space-y-2">
                {PERSONAL_MENU.map((item) => (
                  <NavLink key={item.href} item={item} isActive={isActive} loc={loc} />
                ))}

                {!joined ? (
                  <NavLink
                    item={{ href: "/student/referrals/join", icon: faHandHoldingDollar, key: "referrals" }}
                    isActive={isActive}
                    loc={loc}
                  />
                ) : null}

                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-4 rounded-2xl px-4 py-2.5 text-md font-medium text-rose-600 hover:bg-rose-50"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} className="text-[18px]" />
                  <span>{loc("logout", "Logout")}</span>
                </button>
              </nav>
            </div>

            {joined ? (
              <div className="rounded-3xl border border-slate-300 bg-white p-3.5">
                <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  {loc("referral_section", "Referral program")}
                </p>
                <nav className="space-y-2">
                  {REFERRAL_MENU.map((item) => (
                    <NavLink key={item.href} item={item} isActive={isActive} loc={loc} />
                  ))}
                </nav>
              </div>
            ) : null}
          </div>
        </aside>

        <section>{children}</section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div
          className="mx-auto flex w-full max-w-[1700px] items-center justify-between px-10 py-3 text-sm text-slate-500"
          dir={direction}
        >
          <span>{loc("footer_rights", "All rights reserved © 2026 Course English")}</span>
          <span className="text-slate-400">CourseEnglish</span>
        </div>
      </footer>
    </div>
  );
}
