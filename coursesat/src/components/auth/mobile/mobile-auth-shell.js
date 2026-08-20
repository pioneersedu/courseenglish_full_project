"use client";

import { faArrowLeft, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";

import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import { useLocale } from "@/components/providers/locale-provider";

export default function MobileAuthShell({ children, backHref = "/", showBack = true, title = "", mainClassName = "" }) {
  const router = useRouter();
  const { direction } = useLocale();
  const isRtl = direction === "rtl";

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#E6F0FF] via-[#F5F9FD] to-white">
      {showBack ? (
        <header className="px-4 pb-4 pt-4" dir={direction}>
          {title ? (
            <div className="flex items-center justify-start gap-3">
              <button
                type="button"
                onClick={() => router.push(backHref)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8EEF4] bg-white text-[#102233] shadow-[0_2px_8px_rgba(16,34,51,0.08)]"
                aria-label="Back"
              >
                <FontAwesomeIcon icon={isRtl ? faArrowRight : faArrowLeft} className="text-sm" />
              </button>
              <h1 className="text-[25px] font-bold leading-tight text-[#102233]">{title}</h1>
            </div>
          ) : (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() => router.push(backHref)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8EEF4] bg-white text-[#102233] shadow-[0_2px_8px_rgba(16,34,51,0.08)]"
                aria-label="Back"
              >
                <FontAwesomeIcon icon={isRtl ? faArrowRight : faArrowLeft} className="text-sm" />
              </button>
            </div>
          )}
        </header>
      ) : (
        <div className="h-4 shrink-0" aria-hidden="true" />
      )}

      <main className={`flex flex-1 flex-col px-4 pb-28 pt-2 ${mainClassName}`.trim()} dir={direction}>
        {children}
      </main>

      <MobileBottomNav portal="public" />
    </div>
  );
}
