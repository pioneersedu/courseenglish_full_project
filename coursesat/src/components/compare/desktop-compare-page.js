"use client";

import { useCallback, useMemo } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faTimes } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import {
  buildCompareSlots,
  buildCompareTableRows,
  getCompareBookingUrl,
  getCompareCardTitle,
  getCompareImage,
  getCompareLocation,
} from "@/lib/student-compare";
import { CompareItemPriceAmount, CompareRowValue } from "@/components/compare/compare-price-amount";
import CompareExportPdfButton from "@/components/compare/compare-export-pdf-button";
import { useCompareList } from "@/hooks/use-compare-list";

function DesktopCompareCard({ item, isArabic, currency, activeCurrency, loc, onRemove }) {
  const course = item.course || {};
  const title = getCompareCardTitle(course, isArabic);
  const location = getCompareLocation(course, isArabic);
  const imageSrc = getCompareImage(course);
  const bookingHref = getCompareBookingUrl(item);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.06)]">
      <div className="relative mx-3 mt-3 h-[140px] overflow-hidden rounded-xl bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc} alt={title} className="h-full w-full object-cover" loading="lazy" decoding="async" />
        <button
          type="button"
          onClick={() => onRemove(item)}
          aria-label={loc("remove", "Remove")}
          className="absolute left-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#E32636] text-white shadow-sm"
        >
          <FontAwesomeIcon icon={faTimes} className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 pb-4 pt-3">
        <h3 className="line-clamp-2 text-start text-[15px] font-bold leading-snug text-[#102233]">{title}</h3>
        <p className="line-clamp-1 text-start text-[13px] text-[#64748B]">{location}</p>
        <p className="flex flex-wrap items-center gap-x-1 text-start text-[16px] font-bold text-[#102233]">
          <CompareItemPriceAmount
            item={item}
            kind="total"
            currency={currency}
            activeCurrency={activeCurrency}
            className="inline-flex items-center gap-1 font-bold text-[#102233]"
            iconClassName="h-4 w-4"
          />
          <span className="font-normal text-[#94A3B8]">/</span>
          <span className="text-[13px] font-normal text-[#64748B]">{loc("total_label", "Total")}</span>
        </p>
        <Link
          href={bookingHref}
          className="mt-auto flex h-11 w-full items-center justify-center rounded-xl bg-[#0070CD] text-[14px] font-semibold text-white transition hover:bg-[#005fa8]"
        >
          {loc("book_this_offer", "Book this offer")}
        </Link>
      </div>
    </article>
  );
}

function DesktopComparePlaceholder({ loc }) {
  return (
    <Link
      href="/language-institutes"
      className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D4DFEB] bg-white p-6 text-center transition hover:border-[#0070CD]/40 hover:bg-[#F8FBFF]"
    >
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF3FB] text-2xl font-light text-[#0070CD]">
        +
      </div>
      <span className="text-[14px] font-medium text-[#0070CD]">{loc("add_institute", "Add another institute")}</span>
    </Link>
  );
}

export default function DesktopComparePage() {
  const { direction, language, t } = useLocale();
  const { currency, activeCurrency } = useCurrency();
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const loc = useCallback(
    (key, fallback = "") => t(`pages.student.compare.${key}`, fallback),
    [t],
  );

  const { items, loading, error, removeItem } = useCompareList();
  const rows = useMemo(() => buildCompareTableRows(t, language, currency), [t, language, currency]);
  const slots = useMemo(() => buildCompareSlots(items), [items]);

  return (
    <div dir={direction}>
      <section className="bg-gradient-to-b from-[#EAF3FB] via-[#F3F8FC] to-white pb-10 pt-8">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2 text-sm text-slate-500 shadow-sm">
            <Link href="/" className="hover:text-[#0070CD]">
              {loc("breadcrumb_home", "Home")}
            </Link>
            <FontAwesomeIcon icon={faChevronLeft} className={`h-3 w-3 text-slate-400 ${isRtl ? "rotate-180" : ""}`} />
            <span className="text-[#102233]">{loc("breadcrumb_current", "Compare")}</span>
          </div>
          <h1 className="text-center text-4xl font-bold text-[#102233] md:text-[42px]">
            {loc("page_heading", "Compare")}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16">
        {loading && <div className="py-20 text-center text-slate-500">{loc("loading", "Loading...")}</div>}

        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">{error}</div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="py-16 text-center">
            <h2 className="text-2xl font-semibold text-[#102233]">{loc("empty", "No courses in compare list")}</h2>
            <p className="mt-2 text-slate-500">{loc("empty_sub", "Add courses from cards using the compare icon.")}</p>
            <Link
              href="/language-institutes"
              className="mt-6 inline-flex items-center rounded-xl bg-[#0070CD] px-8 py-3.5 text-[15px] font-semibold text-white hover:bg-[#005fa8]"
            >
              {loc("explore", "Explore Courses")}
            </Link>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <>
            <h2 className={`mb-6 text-xl font-bold text-[#102233] ${isRtl ? "text-right" : "text-left"}`}>
              {loc("institutes_section", "Compare institutes")} ({items.length})
            </h2>

            <div className="mb-8 grid grid-cols-5 gap-5">
              {slots.map((item, index) =>
                item ? (
                  <DesktopCompareCard
                    key={`${item.course_type}:${item.course_id}`}
                    item={item}
                    isArabic={isArabic}
                    currency={currency}
                    activeCurrency={activeCurrency}
                    loc={loc}
                    onRemove={removeItem}
                  />
                ) : (
                  <DesktopComparePlaceholder key={`placeholder-${index}`} loc={loc} />
                ),
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white">
              {rows.map((row, rowIndex) => (
                <div key={row.key}>
                  <div
                    className={`px-5 py-3.5 text-[14px] font-semibold text-[#102233] ${
                      row.isTotal ? "bg-[#EAF3FB]" : "bg-[#F4F6F8]"
                    } ${isRtl ? "text-right" : "text-left"}`}
                  >
                    {row.label}
                  </div>
                  <div className={`grid grid-cols-5 gap-5 bg-white px-5 py-4 ${row.isTotal ? "bg-[#F8FBFF]" : ""}`}>
                    {slots.map((item, index) => (
                      <div
                        key={`${row.key}-${index}`}
                        className={`text-start text-[14px] leading-snug ${
                          row.isTotal ? "font-bold text-[#0070CD]" : "font-normal text-[#334155]"
                        }`}
                      >
                        {item ? (
                          <CompareRowValue row={row} item={item} currency={currency} activeCurrency={activeCurrency} />
                        ) : null}
                      </div>
                    ))}
                  </div>
                  {rowIndex < rows.length - 1 ? <div className="h-px bg-[#EEF2F6]" /> : null}
                </div>
              ))}
            </div>

            <CompareExportPdfButton items={items} rows={rows} className="mt-8 items-center" />
          </>
        )}
      </section>
    </div>
  );
}
