"use client";

import {
  faArrowRightArrowLeft,
  faBookmark,
  faChevronLeft,
  faClipboardList,
  faGrip,
  faRightFromBracket,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { useDashboardLogout } from "@/hooks/use-dashboard-logout";

const MENU = [
  { href: "/counselor/dashboard", icon: faGrip, key: "dashboard" },
  { href: "/counselor/followups", icon: faClipboardList, key: "followups" },
  { href: "/counselor/students", icon: faUsers, key: "students" },
  { href: "/counselor/bookings", icon: faBookmark, key: "bookings" },
  { href: "/compare", icon: faArrowRightArrowLeft, key: "compare" },
];

export default function CounselorDesktopShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();
  const logout = useDashboardLogout();
  const loc = (key, fallback = "") => t(`pages.counselor.nav.${key}`, fallback);

  const isActive = (href) => {
    if (href === "/counselor/dashboard") return pathname === "/counselor/dashboard";
    return pathname?.startsWith(href);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F4F7]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between px-6 py-3" dir="ltr">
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

          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#E8F1F8] px-4 py-2.5 text-sm font-medium text-[#102233]"
            dir="ltr"
          >
            <FontAwesomeIcon icon={faChevronLeft} className="text-sm" />
            {loc("back_to_site", "Back to site")}
          </button>
        </div>
      </header>

      <main
        className="mx-auto grid w-full max-w-[1700px] flex-1 grid-cols-[172px_minmax(0,1fr)] gap-3 px-4 py-4"
        dir="ltr"
      >
        <aside dir="ltr">
          <div className="sticky top-4 rounded-2xl border border-slate-300 bg-white p-2">
            <nav className="space-y-1">
              {MENU.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-[13px] font-medium transition ${
                    isActive(item.href)
                      ? "bg-[#1277BE] text-white"
                      : "text-[#122333] hover:bg-slate-50"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={item.icon}
                    className={`text-[13px] ${isActive(item.href) ? "text-white" : "text-[#1277BE]"}`}
                  />
                  <span>{loc(item.key, item.key)}</span>
                </Link>
              ))}

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-[13px] font-medium text-rose-600 hover:bg-rose-50"
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="text-[13px]" />
                <span>{loc("logout", "Logout")}</span>
              </button>
            </nav>
          </div>
        </aside>

        <section className="min-w-0 text-[12px]">{children}</section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div
          className="mx-auto flex w-full max-w-[1700px] items-center justify-between px-6 py-2 text-xs text-slate-500"
          dir="ltr"
        >
          <span>{loc("footer_rights", "All rights reserved © 2026 Course English")}</span>
          <span className="text-slate-400">{loc("footer_label", "Counselor Portal")}</span>
        </div>
      </footer>
    </div>
  );
}
