"use client";

import Link from "next/link";
import { useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight, faFilePdf } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useApi } from "@/lib/api";
import { buildStudentInvoiceFilename } from "@/lib/booking-invoice";
import { downloadAuthFile } from "@/lib/download-auth-file";
import { formatCurrency, formatDate } from "@/lib/format";
import { pickBookingImage, pickSchoolLogo } from "@/lib/student-media";
import { bookingReference, studentBookingDetailsPath } from "@/lib/student-booking-url";
import { bookingStatusClass, bookingStatusLabel } from "@/lib/counselor-booking-status";

function bookingListKey(item, index) {
  return bookingReference(item) || `booking-${index}`;
}

export default function MobileStudentBookings() {
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const isArabic = language === "ar";
  const loc = (key, fallback = "") => t(`pages.student.bookings.${key}`, fallback);
  const { data, loading } = useApi("/courseenglish/student/bookings");
  const bookings = Array.isArray(data?.data) ? data.data : [];

  const handleDownloadPdf = useCallback(
    async (event, item) => {
      event.preventDefault();
      event.stopPropagation();
      const reference = bookingReference(item);
      if (!reference) return;

      const filename = buildStudentInvoiceFilename(
        item.student_name || item.contact_name,
        reference,
      );

      try {
        await downloadAuthFile(
          `/courseenglish/student/bookings/${encodeURIComponent(reference)}/pdf?lang=${isArabic ? "ar" : "en"}`,
          filename,
        );
      } catch {
        // Ignore download errors on mobile list tap.
      }
    },
    [isArabic],
  );

  if (loading) {
    return <div className="py-12 text-center text-slate-500">...</div>;
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl bg-white px-6 py-10 text-center shadow-[0_2px_12px_rgba(16,34,51,0.06)]">
        <h3 className="text-xl font-semibold text-[#102233]">{loc("empty", "No bookings yet")}</h3>
        <p className="mt-2 text-sm text-slate-500">{loc("empty_sub", "Start by booking from institutes page.")}</p>
        <Link
          href="/language-institutes"
          className="mt-5 inline-block rounded-2xl bg-[#0070CD] px-8 py-3.5 text-[15px] font-semibold text-white"
        >
          {loc("explore", "Explore")}
        </Link>
      </div>
    );
  }

  const chevron = isRtl ? faChevronLeft : faChevronRight;

  return (
    <div className="space-y-4" dir={direction}>
      {bookings.map((item, index) => {
        const reference = bookingReference(item);
        const href = studentBookingDetailsPath(reference);
        const schoolTitle = isArabic
          ? `${item.school_ar_name || "-"} - ${item.city_ar_name || item.city_name || "-"}`
          : `${item.school_name || "-"} - ${item.city_name || "-"}`;
        const courseName = isArabic ? item.course_ar_name || item.course_name : item.course_name || item.course_ar_name;

        return (
          <article
            key={bookingListKey(item, index)}
            className="overflow-hidden rounded-[20px] border border-[#E8ECF1] bg-white shadow-[0_2px_12px_rgba(16,34,51,0.06)]"
          >
            <Link href={href} className="block">
              <div className="flex items-center justify-between gap-2 border-b border-[#EEF2F6] px-4 py-3">
                <div className="min-w-0 text-[13px] font-medium text-[#102233]">
                  {loc("booking_no", "Booking #")}{" "}
                  <span dir="ltr">{reference}</span>
                </div>
                {item.status ? (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusClass(item.status)}`}
                  >
                    {bookingStatusLabel(item.status, {}, loc)}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-[auto_1fr] gap-3 px-4 py-4" dir={isRtl ? "rtl" : "ltr"}>
                <div className="h-[84px] shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-white">
                  <img
                    src={pickSchoolLogo(item) || pickBookingImage(item)}
                    alt={item.school_name || courseName || "booking"}
                    className="h-full w-auto max-w-[120px] object-contain p-1.5"
                    loading="lazy" decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/hero.png";
                    }}
                  />
                </div>
                <div className={`min-w-0 ${isRtl ? "text-right" : "text-left"}`}>
                  <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#102233]">{schoolTitle}</h3>
                  <p className="mt-2 text-[12px] text-[#94A3B8]">
                    {loc("course_name", "Course")} :{" "}
                    <span className="font-medium text-[#102233]">{courseName || "-"}</span>
                  </p>
                  <p className="mt-1 text-[12px] text-[#94A3B8]">
                    {loc("weeks", "Weeks")} :{" "}
                    <span className="font-medium text-[#102233]">{item.weeks || "-"}</span>
                  </p>
                  <p className="mt-1 text-[12px] text-[#94A3B8]">
                    {loc("start_date", "Start Date")} :{" "}
                    <span className="font-medium text-[#102233]" dir="ltr">
                      {formatDate(item.start_date)}
                    </span>
                  </p>
                </div>
              </div>
            </Link>

            <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-0">
              <p className="flex items-baseline gap-2 whitespace-nowrap text-[16px] font-semibold leading-none text-[#102233]">
                <span>{loc("total", "Total")}</span>
                <span dir="ltr">
                  {formatCurrency(item.final_price || item.total || 0, item.currency || "SAR", language)}
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(event) => handleDownloadPdf(event, item)}
                  className="grid h-10 w-10 place-items-center rounded-full border border-[#E2E8F0] bg-white text-[#0070CD] shadow-sm transition active:scale-95"
                  aria-label={loc("download_pdf", "Download PDF")}
                >
                  <FontAwesomeIcon icon={faFilePdf} className="text-[15px]" />
                </button>
                <Link
                  href={href}
                  className="grid h-10 w-10 place-items-center rounded-full text-[#64748B]"
                  aria-label={loc("view_details", "View details")}
                >
                  <FontAwesomeIcon icon={chevron} className="text-[14px]" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
