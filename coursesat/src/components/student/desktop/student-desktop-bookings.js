"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faFilePdf, faXmark } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useApi } from "@/lib/api";
import { buildBookingInvoiceHtmlAsync, buildStudentInvoiceFilename } from "@/lib/booking-invoice";
import { downloadAuthFile } from "@/lib/download-auth-file";
import { fetchBookingDetail } from "@/lib/language-course-booking-api";
import { formatCurrency, formatDate } from "@/lib/format";
import { pickBookingImage, pickSchoolLogo } from "@/lib/student-media";
import {
  BOOKING_STATUS_WORKFLOW,
  bookingStatusClass,
  bookingStatusLabel,
  workflowStepState,
} from "@/lib/counselor-booking-status";

function bookingListKey(item, index) {
  return (
    item?.reference_no
    || item?.booking_id
    || (item?.id != null ? `${item.booking_type || item.course_type || "booking"}-${item.id}` : null)
    || `booking-${index}`
  );
}

export default function StudentDesktopBookings() {
  const { direction, language, t } = useLocale();
  const isArabic = language === "ar";
  const loc = (key, fallback = "") => t(`pages.student.bookings.${key}`, fallback);
  const confirmLoc = (key, fallback = "") => t(`pages.student.confirmation.${key}`, fallback);
  const { data, loading } = useApi("/courseenglish/student/bookings");
  const bookings = Array.isArray(data?.data) ? data.data : [];

  const invoiceLabels = useMemo(
    () => ({
      view_invoice: loc("view_invoice", "View invoice"),
      student_copy: confirmLoc("student_copy", "Initial Quotation"),
      total: loc("total", "Total"),
      student_name: confirmLoc("student_name", "Student Name"),
      start_date: loc("start_date", "Start Date"),
      booking_no: loc("booking_no", "Booking #"),
      course_name: loc("course_name", "Course"),
      booking_summary: confirmLoc("booking_summary", "Booking Summary"),
      success_title: confirmLoc("title", "Your request was sent successfully"),
      success_subtitle: confirmLoc("subtitle", "Our team will review your request and contact you via WhatsApp."),
      price_summary: confirmLoc("price_summary", "Price Summary"),
      total_discount: confirmLoc("total_discount", "Total Discount"),
      grand_total: confirmLoc("grand_total", "Total (includes all fees)"),
      course_details: confirmLoc("course_details", "Course Details"),
      course_start: confirmLoc("course_start", "Course start"),
      duration: confirmLoc("duration", "Duration"),
      weeks: confirmLoc("weeks", "weeks"),
      acc_details: confirmLoc("acc_details", "Accommodation Details"),
      add_services: confirmLoc("add_services", "Additional Services"),
      payment_methods: confirmLoc("payment_methods", "Payment Methods"),
      payment_hint: confirmLoc("payment_hint", "You can pay via bank transfer to any of the following banks"),
      beneficiary: confirmLoc("beneficiary", "Beneficiary"),
      account: confirmLoc("account", "Account"),
    }),
    [loc, confirmLoc],
  );

  const [invoiceModal, setInvoiceModal] = useState({
    open: false,
    booking: null,
    html: null,
    loading: false,
  });

  const closeInvoiceModal = useCallback(() => {
    setInvoiceModal({ open: false, booking: null, html: null, loading: false });
  }, []);

  const handleOpenInvoice = useCallback(
    async (item) => {
      setInvoiceModal({ open: true, booking: item, html: null, loading: true });

      try {
        const reference = item.reference_no || item.booking_id;
        const detail = reference ? await fetchBookingDetail(reference) : item;
        const booking = {
          ...(detail || item),
          status: detail?.status || item.status,
          booking_id: detail?.booking_id || detail?.reference_no || item.booking_id || item.reference_no,
          reference_no: detail?.reference_no || item.reference_no || item.booking_id,
        };
        const html = await buildBookingInvoiceHtmlAsync(booking, { isArabic, labels: invoiceLabels });
        setInvoiceModal({
          open: true,
          booking,
          html,
          loading: false,
        });
      } catch {
        const html = await buildBookingInvoiceHtmlAsync(item, { isArabic, labels: invoiceLabels });
        setInvoiceModal({
          open: true,
          booking: item,
          html,
          loading: false,
        });
      }
    },
    [isArabic, invoiceLabels],
  );

  const handleDownloadInvoice = useCallback(async () => {
    if (!invoiceModal.booking) return;
    const reference =
      invoiceModal.booking.reference_no
      || invoiceModal.booking.booking_id
      || invoiceModal.booking.id;
    if (!reference) return;

    const filename = buildStudentInvoiceFilename(
      invoiceModal.booking.student_name || invoiceModal.booking.contact_name,
      reference,
    );

    try {
      await downloadAuthFile(
        `/courseenglish/student/bookings/${encodeURIComponent(reference)}/pdf?lang=${isArabic ? "ar" : "en"}`,
        filename,
      );
    } catch {
      // Keep modal open if PDF download fails.
    }
  }, [invoiceModal.booking, isArabic]);

  if (loading) {
    return <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">...</div>;
  }

  return (
    <div className="space-y-6" dir={direction}>
      <section>
        <h1 className="text-2xl font-medium leading-[1.1] text-[#102233] md:text-4xl">{loc("title", "My Bookings")}</h1>
        <p className="mt-3 text-[15px] text-slate-500 md:text-lg">{loc("subtitle", "All your requests in one place.")}</p>
      </section>

      {bookings.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="text-[30px] font-semibold text-[#102233]">{loc("empty", "No bookings yet")}</h3>
          <p className="mt-2 text-[18px] text-slate-500">{loc("empty_sub", "Start by booking from institutes page.")}</p>
          <Link
            href="/language-institutes"
            className="mt-5 inline-block rounded-2xl bg-[#1277BE] px-8 py-4 text-[18px] font-medium text-white"
          >
            {loc("explore", "Explore")}
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {bookings.map((item, index) => (
            <article
              key={bookingListKey(item, index)}
              className="flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0 flex items-center gap-1 text-[12px] font-medium text-[#102233]">
                  <span className="shrink-0">{loc("booking_no", "Booking #")}</span>
                  <span className="truncate" dir="ltr">{item.booking_id || item.reference_no || item.id}</span>
                </div>
                {item.status ? (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${bookingStatusClass(item.status)}`}
                  >
                    {bookingStatusLabel(item.status, {}, loc)}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-3">
                <div className="h-[84px] overflow-hidden rounded-2xl border border-slate-100 bg-white">
                  <img
                    src={pickSchoolLogo(item) || pickBookingImage(item)}
                    alt={item.school_name || item.course_name || "booking"}
                    className="h-full w-auto max-w-[150px] object-contain p-1.5"
                    loading="lazy" decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/assets/hero.png";
                    }}
                  />
                </div>

                <div className="flex h-full min-w-0 flex-col justify-start text-start">
                  <h3 className="mb-1.5 line-clamp-2 text-[14px] font-semibold leading-tight text-[#102233]">
                    {isArabic
                      ? `${item.school_ar_name || "-"} - ${item.school_name || "-"}`
                      : `${item.school_name || "-"} - ${item.city_name || "-"}`}
                  </h3>
                  <div className="flex flex-col gap-1">
                    <p className="flex items-center gap-1 text-[12px] text-[#a0aaba]">
                      <span className="shrink-0">{loc("course_name", "Course")} :</span>
                      <span className="truncate font-medium text-[#102233]">
                        {isArabic ? item.course_ar_name || item.course_name : item.course_name}
                      </span>
                    </p>
                    <p className="flex items-center gap-1 text-[12px] text-[#a0aaba]">
                      <span className="shrink-0">{loc("weeks", "Weeks")} :</span>
                      <span className="font-medium text-[#102233]">{item.weeks || "-"}</span>
                    </p>
                    <p className="flex items-center gap-1 text-[12px] text-[#a0aaba]">
                      <span className="shrink-0">{loc("start_date", "Start Date")} :</span>
                      <span className="font-medium text-[#102233]" dir="ltr">
                        {formatDate(item.start_date)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                <p className="flex items-baseline gap-2 whitespace-nowrap text-[16px] font-semibold leading-none text-[#102233]">
                  <span>{loc("total", "Total")}</span>
                  <span dir="ltr">
                    {formatCurrency(item.final_price || item.total || 0, item.currency || "SAR", language)}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => handleOpenInvoice(item)}
                  title={loc("view_invoice", "View invoice")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1277BE] px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#0e5f97]"
                >
                  <FontAwesomeIcon icon={faFilePdf} className="text-[11px]" />
                  {loc("view_invoice_short", "View")}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {invoiceModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
          <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <span className="text-sm font-normal text-slate-500">
                  {loc("booking_no", "Booking #")}{" "}
                  <span dir="ltr">
                    {invoiceModal.booking?.booking_id
                      || invoiceModal.booking?.reference_no
                      || invoiceModal.booking?.id}
                  </span>
                </span>
                {invoiceModal.booking?.status ? (
                  <div className="mt-2 overflow-x-auto">
                    {["rejected", "cancelled"].includes(invoiceModal.booking.status) ? (
                      <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-medium ${bookingStatusClass(invoiceModal.booking.status)}`}
                      >
                        {bookingStatusLabel(invoiceModal.booking.status, {}, loc)}
                      </span>
                    ) : (
                      <div className="flex min-w-max items-center gap-1 pb-1">
                        {BOOKING_STATUS_WORKFLOW.map((step, index) => {
                          const state = workflowStepState(step, invoiceModal.booking.status);
                          const isLast = index === BOOKING_STATUS_WORKFLOW.length - 1;

                          return (
                            <div key={step} className="flex items-center">
                              <div
                                className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                                  state === "current"
                                    ? "bg-[#1277BE] text-white ring-2 ring-[#1277BE]/30 ring-offset-1"
                                    : state === "done"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {bookingStatusLabel(step, {}, loc)}
                              </div>
                              {!isLast ? (
                                <span className="mx-1 text-slate-300" aria-hidden="true">
                                  →
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                <button
                  type="button"
                  onClick={handleDownloadInvoice}
                  disabled={!invoiceModal.booking || invoiceModal.loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1277BE] px-3 py-2 text-[12px] font-medium text-white transition hover:bg-[#0e5f97] disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faDownload} className="text-[13px]" />
                  {loc("download_invoice", "Download")}
                </button>
                <button
                  type="button"
                  onClick={closeInvoiceModal}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden bg-slate-50">
              {invoiceModal.loading ? (
                <div className="flex h-[78vh] items-center justify-center text-sm text-slate-500">...</div>
              ) : invoiceModal.html ? (
                <iframe title="Invoice" srcDoc={invoiceModal.html} className="h-[78vh] w-full border-none" />
              ) : (
                <div className="flex h-[78vh] items-center justify-center text-sm text-slate-500">...</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
