"use client";

import {
  faArrowLeft,
  faArrowRightArrowLeft,
  faBars,
  faBookmark,
  faClipboardList,
  faGrip,
  faRightFromBracket,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useDashboardLogout } from "@/hooks/use-dashboard-logout";

const MENU = [
  { href: "/counselor/dashboard", icon: faGrip, key: "dashboard" },
  { href: "/counselor/followups", icon: faClipboardList, key: "followups" },
  { href: "/counselor/students", icon: faUsers, key: "students" },
  { href: "/counselor/bookings", icon: faBookmark, key: "bookings" },
  { href: "/compare", icon: faArrowRightArrowLeft, key: "compare" },
];

export default function MobileCounselorShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLocale();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const logout = useDashboardLogout();
  const loc = (key, fallback = "") => t(`pages.counselor.nav.${key}`, fallback);

  const isActive = (href) => {
    if (href === "/counselor/dashboard") return pathname === "/counselor/dashboard";
    return pathname?.startsWith(href);
  };

  const currentPage = MENU.find((item) => isActive(item.href)) || MENU[0];
  const pageTitle = loc(currentPage.key, currentPage.key);

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F4F7]">
      <header className="border-b border-slate-200 bg-white" dir="ltr">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm"
            >
              <FontAwesomeIcon icon={faArrowLeft} />
            </button>
            <h1 className="truncate text-lg font-medium text-[#102233]">{pageTitle}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link href="/" className="flex items-center">
              <Image
                src="/assets/logo/logo.png"
                alt="Course English"
                width={120}
                height={40}
                className="h-8 w-auto object-contain"
                unoptimized
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-lg bg-slate-50 text-slate-700"
            >
              <FontAwesomeIcon icon={faBars} className="text-xl" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-5" dir="ltr">
        {children}
      </main>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex" dir="ltr">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex h-full w-64 max-w-[80vw] flex-col overflow-y-auto bg-[#F2F4F7] p-4 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-500 shadow-sm"
            >
              <FontAwesomeIcon icon={faXmark} className="text-xl" />
            </button>
            <div className="mt-12">
              <nav className="space-y-2 rounded-3xl bg-white p-3.5 shadow-sm" dir="ltr">
                {MENU.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive(item.href)
                        ? "bg-[#1277BE] text-white"
                        : "text-[#122333] hover:bg-slate-50"
                    }`}
                  >
                    <FontAwesomeIcon
                      icon={item.icon}
                      className={`text-[15px] ${isActive(item.href) ? "text-white" : "text-[#1277BE]"}`}
                    />
                    <span>{loc(item.key, item.key)}</span>
                  </Link>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} className="text-[15px]" />
                  <span>{loc("logout", "Logout")}</span>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 bg-white">
        <div
          className="flex items-center justify-between px-4 py-3 text-xs text-slate-500"
          dir="ltr"
        >
          <span>{loc("footer_rights", "All rights reserved © 2026 Course English")}</span>
          <span className="text-slate-400">{loc("footer_label", "Counselor Portal")}</span>
        </div>
      </footer>
    </div>
  );
}
