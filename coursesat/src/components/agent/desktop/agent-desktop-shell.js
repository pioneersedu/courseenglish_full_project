"use client";

import {
  faArrowRightArrowLeft,
  faChevronLeft,
  faChevronRight,
  faGrip,
  faHandHoldingDollar,
  faPercent,
  faRightFromBracket,
  faUser,
  faUsers,
  faWallet,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import DashboardLanguageSwitcher from "@/components/shared/dashboard-language-switcher";
import { useDashboardLogout } from "@/hooks/use-dashboard-logout";

const MENU = [
  { href: "/agent/dashboard", icon: faGrip, key: "dashboard" },
  { href: "/agent/students", icon: faUsers, key: "students" },
  { href: "/agent/commissions", icon: faPercent, key: "commissions" },
  { href: "/agent/payouts", icon: faWallet, key: "payouts" },
  { href: "/agent/referrals", icon: faHandHoldingDollar, key: "referrals" },
  { href: "/compare", icon: faArrowRightArrowLeft, key: "compare" },
  { href: "/agent/profile", icon: faUser, key: "profile" },
];

export default function AgentDesktopShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const logout = useDashboardLogout();
  const loc = (key, fallback = "") => t(`pages.agent.nav.${key}`, fallback);

  const isActive = (href) => {
    if (href === "/agent/dashboard") return pathname === "/agent/dashboard";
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
          <div className="sticky top-6 rounded-3xl border border-slate-300 bg-white p-3.5">
            <nav className="space-y-2">
              {MENU.map((item) => (
                <Link
                  key={item.href}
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
              ))}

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
        </aside>

        <section>{children}</section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div
          className="mx-auto flex w-full max-w-[1700px] items-center justify-between px-10 py-3 text-sm text-slate-500"
          dir={direction}
        >
          <span>{loc("footer_rights", "All rights reserved © 2026 Course English")}</span>
          <span className="text-slate-400">{loc("footer_label", "Agent Portal")}</span>
        </div>
      </footer>
    </div>
  );
}
