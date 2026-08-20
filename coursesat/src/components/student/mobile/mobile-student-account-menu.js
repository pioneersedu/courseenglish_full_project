"use client";

import Link from "next/link";
import Image from "next/image";
import { faChevronLeft, faChevronRight, faUser } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useLocale } from "@/components/providers/locale-provider";
import DashboardLanguageSwitcher from "@/components/shared/dashboard-language-switcher";
import { useApi } from "@/lib/api";
import { useDashboardLogout } from "@/hooks/use-dashboard-logout";
import { useStudentReferralProgram } from "@/hooks/use-student-referral-program";

const PERSONAL_MENU = [
  { href: "/student/dashboard", icon: "/assets/icons/account-menu/dashboard.svg", key: "dashboard" },
  { href: "/student/profile", icon: "/assets/icons/account-menu/profile.svg", key: "profile" },
  { href: "/student/bookings", icon: "/assets/icons/account-menu/bookings.svg", key: "bookings" },
  { href: "/wishlist", icon: "/assets/icons/account-menu/wishlist.svg", key: "wishlist" },
  { href: "/compare", icon: "/assets/icons/account-menu/compare.svg", key: "compare" },
];

const REFERRAL_MENU = [
  { href: "/student/referrals", icon: "/assets/icons/account-menu/referrals.svg", key: "referrals" },
];

function MenuIcon({ src }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(16,34,51,0.08)]">
      <Image src={src} alt="" width={22} height={22} className="h-[22px] w-[22px] object-contain" unoptimized />
    </span>
  );
}

function MenuRow({ isRtl, chevron, iconSrc, label, onClick, href, danger = false }) {
  const labelClass = danger
    ? "flex-1 text-[15px] font-medium text-[#EF4444]"
    : "flex-1 text-[15px] font-medium text-[#102233]";
  const chevronClass = "shrink-0 text-[12px] text-[#102233]";

  const content = isRtl ? (
    <>
      <FontAwesomeIcon icon={chevron} className={chevronClass} />
      <span className={`${labelClass} text-right`}>{label}</span>
      <MenuIcon src={iconSrc} />
    </>
  ) : (
    <>
      <MenuIcon src={iconSrc} />
      <span className={`${labelClass} text-left`}>{label}</span>
      <FontAwesomeIcon icon={chevron} className={chevronClass} />
    </>
  );

  const rowClass = "flex items-center gap-3 py-3 transition active:opacity-70";

  if (href) {
    return (
      <Link href={href} className={rowClass} dir="ltr">
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={`${rowClass} w-full`} dir="ltr">
      {content}
    </button>
  );
}

function MenuSection({ children, title }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-2 shadow-[0_2px_12px_rgba(16,34,51,0.06)]">
      {title ? (
        <p className="px-1 pb-1 pt-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</p>
      ) : null}
      {children}
    </div>
  );
}

export default function MobileStudentAccountMenu() {
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const logout = useDashboardLogout();
  const { joined } = useStudentReferralProgram();
  const loc = (key, fallback = "") => t(`pages.student.nav.${key}`, fallback);
  const locAccount = (key, fallback = "") => t(`pages.student.account.${key}`, fallback);

  const { data: meData } = useApi("/courseenglish/student/me");
  const user = meData?.data || {};
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || locAccount("default_user_name");
  const email = user?.email || "";

  const chevron = isRtl ? faChevronLeft : faChevronRight;

  return (
    <div
      className="min-h-[calc(100vh-80px)] bg-gradient-to-b from-[#EAF3FB] via-[#F3F7FB] to-[#F8FAFC] px-4 pb-6 pt-5"
      dir={direction}
    >
      <div className="mb-3 flex items-center justify-end">
        <DashboardLanguageSwitcher />
      </div>

      <div className="my-4 rounded-2xl bg-white px-4 py-4 shadow-[0_2px_12px_rgba(16,34,51,0.06)]">
        <div className="flex items-center gap-3" dir="ltr">
          {isRtl ? (
            <>
              <div className="min-w-0 flex-1 text-right">
                <p className="text-base font-semibold text-[#102233]">
                  {locAccount("welcome", "Welcome, {name}").replace("{name}", firstName)}
                </p>
                {email ? (
                  <p className="mt-0.5 truncate text-sm text-slate-500" dir="ltr">{email}</p>
                ) : null}
              </div>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8EEF4] text-[#94A3B8]">
                <FontAwesomeIcon icon={faUser} className="text-xl" />
              </div>
            </>
          ) : (
            <>
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8EEF4] text-[#94A3B8]">
                <FontAwesomeIcon icon={faUser} className="text-xl" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-[#102233]">
                  {locAccount("welcome", "Welcome, {name}").replace("{name}", firstName)}
                </p>
                {email ? (
                  <p className="mt-0.5 truncate text-sm text-slate-500">{email}</p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-2 space-y-3">
        <MenuSection>
          {PERSONAL_MENU.map((item) => (
            <MenuRow
              key={item.href}
              isRtl={isRtl}
              chevron={chevron}
              iconSrc={item.icon}
              label={loc(item.key, item.key)}
              href={item.href}
            />
          ))}

          {!joined ? (
            <MenuRow
              isRtl={isRtl}
              chevron={chevron}
              iconSrc="/assets/icons/account-menu/referrals.svg"
              label={loc("referrals", "Referrals")}
              href="/student/referrals/join"
            />
          ) : null}

          <MenuRow
            isRtl={isRtl}
            chevron={chevron}
            iconSrc="/assets/icons/account-menu/logout.svg"
            label={loc("logout", "Logout")}
            onClick={logout}
            danger
          />
        </MenuSection>

        {joined ? (
          <MenuSection title={loc("referral_section", "Referral program")}>
            {REFERRAL_MENU.map((item) => (
              <MenuRow
                key={item.href}
                isRtl={isRtl}
                chevron={chevron}
                iconSrc={item.icon}
                label={loc(item.key, item.key)}
                href={item.href}
              />
            ))}
          </MenuSection>
        ) : null}
      </div>
    </div>
  );
}
