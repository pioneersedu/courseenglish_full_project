"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowRight, faTimes } from "@fortawesome/free-solid-svg-icons";

import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import { useClientAuth } from "@/hooks/use-client-auth";
import {
  buildCompareTableRows,
  getCompareBookingUrl,
  getCompareCardTitle,
  getCompareImage,
  getCompareLocation,
} from "@/lib/student-compare";
import { CompareItemPriceAmount, CompareRowValue } from "@/components/compare/compare-price-amount";
import CompareExportPdfButton from "@/components/compare/compare-export-pdf-button";
import { useCompareList } from "@/hooks/use-compare-list";

const CARD_WIDTH = 160;
const CARD_GAP = 10;

function trackWidth(count) {
  return count * CARD_WIDTH + Math.max(0, count - 1) * CARD_GAP;
}

export default function MobileComparePage() {
  const router = useRouter();
  const { direction, language, t } = useLocale();
  const { currency, activeCurrency } = useCurrency();
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const { ready, isAuthenticated, role } = useClientAuth();
  const [navPortal, setNavPortal] = useState("public");

  const loc = useCallback(
    (key, fallback = "") => t(`pages.student.compare.${key}`, fallback),
    [t],
  );
  const navLoc = useCallback(
    (key, fallback = "") => t(`pages.student.nav.${key}`, fallback),
    [t],
  );

  const { items, loading, error, removeItem, clearAll } = useCompareList();
  const scrollRefs = useRef([]);

  useEffect(() => {
    if (!ready) return;
    setNavPortal(isAuthenticated && role !== "lg_agent" && role !== "counsellor" ? "student" : "public");
  }, [ready, isAuthenticated, role]);

  const syncScroll = useCallback((source) => {
    const left = source.scrollLeft;
    scrollRefs.current.forEach((el) => {
      if (el && el !== source) {
        el.scrollLeft = left;
      }
    });
  }, []);

  const registerScrollRef = useCallback(
    (index) => (node) => {
      scrollRefs.current[index] = node;
    },
    [],
  );

  const rows = useMemo(() => buildCompareTableRows(t, language, currency), [t, language, currency]);

  const backHref = navPortal === "student" ? "/student/account" : "/";
  const pageTitle = `${navLoc("compare", "Compare")} (${items.length})`;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-[#EEF2F6] bg-white px-4 pb-3 pt-4" dir={direction}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(backHref)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5EAF0] bg-white text-[#102233] shadow-[0_1px_4px_rgba(16,34,51,0.06)]"
            >
              <FontAwesomeIcon icon={isRtl ? faArrowRight : faArrowLeft} className="text-sm" />
            </button>
            <h1 className="truncate text-[17px] font-semibold text-[#102233]">{pageTitle}</h1>
          </div>

          {items.length > 0 ? (
            <button
              type="button"
              onClick={clearAll}
              className="shrink-0 text-[15px] font-medium text-[#0070CD]"
            >
              {loc("clear_all", "Clear all")}
            </button>
          ) : null}
        </div>
      </header>

      <main className="flex-1 bg-white pb-24 pt-4" dir={direction}>
        {loading && <div className="px-4 py-16 text-center text-slate-500">{loc("loading", "Loading...")}</div>}

        {!loading && error && (
          <div className="mx-4 rounded-2xl bg-red-50 px-4 py-6 text-center text-sm text-red-700">{error}</div>
        )}

        {!loading && !error && items.length > 0 && (
          <>
            <div
              ref={registerScrollRef(0)}
              className="overflow-x-auto px-4 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              onScroll={(event) => syncScroll(event.currentTarget)}
            >
              <div className="flex gap-[10px]" style={{ width: trackWidth(items.length) }}>
                {items.map((item) => {
                  const course = item.course || {};
                  const title = getCompareCardTitle(course, isArabic);
                  const location = getCompareLocation(course, isArabic);
                  const imageSrc = getCompareImage(course);
                  const bookingHref = getCompareBookingUrl(item);

                  return (
                    <article
                      key={`${item.course_type}:${item.course_id}`}
                      className="w-[160px] shrink-0 overflow-hidden rounded-[14px]  bg-white"
                    >
                      <div className="relative mx-2 mt-2 h-[88px] overflow-hidden rounded-[10px] bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imageSrc} alt={title} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                        <button
                          type="button"
                          onClick={() => removeItem(item)}
                          aria-label={loc("remove", "Remove")}
                          className="absolute left-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#E32636] text-white"
                        >
                          <FontAwesomeIcon icon={faTimes} className="h-2.5 w-2.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5 px-2.5 pb-2.5 pt-2">
                        <h3 className="line-clamp-2 text-start text-[12px] font-bold leading-snug text-[#102233]">
                          {title}
                        </h3>
                        <p className="line-clamp-1 text-start text-[10px] text-[#64748B]">{location}</p>
                        <p className="flex flex-wrap items-center gap-x-1 text-start text-[13px] font-bold leading-tight text-[#102233]">
                          <CompareItemPriceAmount
                            item={item}
                            kind="total"
                            currency={currency}
                            activeCurrency={activeCurrency}
                            className="inline-flex items-center gap-1 font-bold text-[#102233]"
                            iconClassName="h-3.5 w-3.5"
                          />
                          <span className="font-normal text-[#94A3B8]">/</span>
                          <span className="text-[11px] font-normal text-[#64748B]">{loc("total_label", "Total")}</span>
                        </p>
                        <Link
                          href={bookingHref}
                          className="mt-1 flex h-9 w-full items-center justify-center rounded-[10px] bg-[#0070CD] px-1 text-[11px] font-semibold text-white"
                        >
                          {loc("book_this_offer", "Book this offer")}
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <div >
              {rows.map((row, rowIndex) => (
                <div key={row.key}>
                  <div
                    className={`px-4 py-3 text-[13px] font-semibold text-[#102233] ${
                      row.isTotal ? "bg-[#EAF3FB]" : "bg-[#F4F6F8]"
                    } ${isRtl ? "text-right" : "text-left"}`}
                  >
                    {row.label}
                  </div>
                  <div
                    ref={registerScrollRef(rowIndex + 1)}
                    className="overflow-x-auto bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    onScroll={(event) => syncScroll(event.currentTarget)}
                  >
                    <div className="flex gap-[10px] px-4 py-3" style={{ width: trackWidth(items.length) + 32 }}>
                      {items.map((item) => (
                        <div
                          key={`${row.key}-${item.course_type}-${item.course_id}`}
                          className={`flex w-[160px] shrink-0 items-center justify-start text-start leading-snug ${
                            row.isTotal
                              ? "text-[14px] font-bold text-[#0070CD]"
                              : "text-[12px] font-normal text-[#334155]"
                          }`}
                        >
                          <CompareRowValue row={row} item={item} currency={currency} activeCurrency={activeCurrency} />
                        </div>
                      ))}
                    </div>
                  </div>
                  {rowIndex < rows.length - 1 ? <div className="h-px bg-[#EEF2F6]" /> : null}
                </div>
              ))}
            </div>

            <CompareExportPdfButton items={items} rows={rows} className="mt-6 items-center px-4" />
          </>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="mx-4 rounded-2xl border border-[#E5EAF0] bg-white px-6 py-10 ">
            <h2 className="text-xl font-semibold text-[#102233]">{loc("empty", "No courses in compare list")}</h2>
            <p className="mt-2 text-sm text-slate-500">{loc("empty_sub", "Add courses from cards using the compare icon.")}</p>
            <Link
              href="/language-institutes"
              className="mt-5 inline-block rounded-2xl bg-[#0070CD] px-8 py-3.5 text-[15px] font-semibold text-white"
            >
              {loc("explore", "Explore Courses")}
            </Link>
          </div>
        )}
      </main>

      <MobileBottomNav portal={navPortal} />
    </div>
  );
}
