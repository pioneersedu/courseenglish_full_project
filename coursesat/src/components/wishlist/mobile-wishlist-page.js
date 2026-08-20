"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";

import MobileStudentWishlist from "@/components/student/mobile/mobile-student-wishlist";
import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import { useLocale } from "@/components/providers/locale-provider";
import { useClientAuth } from "@/hooks/use-client-auth";
import { useWishlistList } from "@/hooks/use-wishlist-list";

export default function MobileWishlistPage() {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const { ready, isAuthenticated, role } = useClientAuth();
  const [navPortal, setNavPortal] = useState("public");
  const { items } = useWishlistList();

  const loc = (key, fallback = "") => t(`pages.student.wishlist.${key}`, fallback);
  const navLoc = (key, fallback = "") => t(`pages.student.nav.${key}`, fallback);

  useEffect(() => {
    if (!ready) return;
    setNavPortal(isAuthenticated && role !== "lg_agent" && role !== "counsellor" ? "student" : "public");
  }, [ready, isAuthenticated, role]);

  const backHref = navPortal === "student" ? "/student/account" : "/";
  const pageTitle = `${navLoc("wishlist", "Wishlist")} (${items.length})`;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#EAF3FB] via-[#F3F7FB] to-[#F8FAFC]">
      <header className="bg-transparent px-4 pb-2 pt-4" dir={direction}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(backHref)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#102233] shadow-[0_2px_8px_rgba(16,34,51,0.08)]"
          >
            <FontAwesomeIcon icon={isRtl ? faArrowRight : faArrowLeft} className="text-sm" />
          </button>
          <h1 className="truncate text-lg font-semibold text-[#102233]">{pageTitle}</h1>
        </div>
        {loc("subtitle", "") ? (
          <p className="mt-2 px-1 text-sm text-slate-500">{loc("subtitle", "Save institutes to revisit and compare later.")}</p>
        ) : null}
      </header>

      <main className="flex-1 px-4 py-2 pb-24" dir={direction}>
        <MobileStudentWishlist />
      </main>

      <MobileBottomNav portal={navPortal} />
    </div>
  );
}
