"use client";

import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import {
  buildSchoolInvoiceFilename,
  buildStudentInvoiceFilename,
  buildStudentNoDiscountInvoiceFilename,
} from "@/lib/booking-invoice";
import { enrichBookingDetail } from "@/lib/booking-discount-lines";
import { downloadAuthFile } from "@/lib/download-auth-file";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import { bookingStatusLabel } from "@/lib/counselor-booking-status";
import { formatMoneyAmount } from "@/lib/format";

function bookingApiType(type) {
  return type === "online_course" || type === "online" ? "online" : "language";
}

function bookingKey(booking) {
  if (!booking) return "";
  return `${bookingApiType(booking.type)}:${booking.id}`;
}

export function pickPrimaryBooking(bookings, schoolName) {
  if (!bookings?.length) return null;
  const linked = bookings.find((b) => b.is_linked);
  if (linked) return linked;
  const needle = String(schoolName || "")
    .toLowerCase()
    .split(/[-–|]/)[0]
    ?.trim();
  if (needle) {
    const match = bookings.find((b) =>
      String(b.school_name || "")
        .toLowerCase()
        .includes(needle),
    );
    if (match) return match;
  }
  return bookings[0];
}

export default function CounselorFollowupBookingPanel({
  bookings = [],
  schoolName = "",
  open,
  onStatusUpdated,
}) {
  const { direction, t } = useLocale();
  const toast = useToast();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.counselor.bookings.${key}`, fallback);
  const followLoc = (key, fallback = "") => t(`pages.counselor.followups.${key}`, fallback);

  const primaryKey = useMemo(() => {
    const primary = pickPrimaryBooking(bookings, schoolName);
    return primary ? bookingKey(primary) : "";
  }, [bookings, schoolName]);

  const [selectedKeyOverride, setSelectedKeyOverride] = useState(null);
  const selectedKey = selectedKeyOverride ?? primaryKey;

  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [pdfError, setPdfError] = useState("");

  const selectedSummary = useMemo(() => {
    if (!selectedKey) return null;
    return bookings.find((b) => bookingKey(b) === selectedKey) || null;
  }, [bookings, selectedKey]);

  const apiType = selectedSummary ? bookingApiType(selectedSummary.type) : null;
  const bookingId = selectedSummary?.id;

  const { data, loading, error, refetch } = useCounselorApi(
    open && apiType && bookingId ? `/counselor/bookings/${apiType}/${bookingId}` : null,
  );

  const booking = data?.data?.booking;
  const detail = data?.data?.detail;
  const documents = data?.data?.documents || {};
  const allowedTransitions = useMemo(() => {
    const raw = data?.data?.allowed_transitions || [];
    return [...new Set(raw)];
  }, [data?.data?.allowed_transitions]);
  const statusLabels = data?.data?.status_labels || {};

  const displayDetail = useMemo(() => enrichBookingDetail(detail), [detail]);

  const labelFor = (value) => bookingStatusLabel(value, statusLabels, loc);
  const formatAmount = (value) => formatMoneyAmount(value, 2);

  const downloadPdf = async (path, filename) => {
    if (!path) {
      setPdfError(loc("pdf_error", "Failed to download PDF."));
      return;
    }
    setDownloading(filename);
    setPdfError("");
    try {
      await downloadAuthFile(path, filename);
    } catch (err) {
      setPdfError(err.message || loc("pdf_error", "Failed to download PDF."));
    } finally {
      setDownloading("");
    }
  };

  const handleStatusUpdate = async (event) => {
    event.preventDefault();
    if (!status || !apiType || !bookingId) return;
    setSaving(true);
    try {
      await fetchCounselorJson(`/counselor/bookings/${apiType}/${bookingId}/status`, {
        method: "POST",
        body: JSON.stringify({
          status,
          note: note || undefined,
          payment_reference: status === "paid" && paymentReference ? paymentReference : undefined,
          payment_method: status === "paid" ? paymentMethod : undefined,
        }),
      });
      toast.success(loc("status_updated", "Booking status updated."));
      setStatus("");
      setNote("");
      setPaymentReference("");
      await refetch();
      onStatusUpdated?.();
    } catch (err) {
      toast.error(err.message || loc("status_error", "Failed to update status."));
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  if (!bookings.length) {
    return (
      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-500">
        {followLoc("no_bookings", "No bookings or quotations yet.")}
      </div>
    );
  }

  const refSlug = booking?.reference_no || selectedSummary?.reference_no || "booking";
  const studentName = detail?.student_name || booking?.contact_name || "student";
  const studentFile = buildStudentInvoiceFilename(studentName, refSlug);
  const studentNoDiscountFile = buildStudentNoDiscountInvoiceFilename(studentName, refSlug);
  const schoolFile = buildSchoolInvoiceFilename(refSlug);
  const basePdfPath = apiType && bookingId ? `/counselor/bookings/${apiType}/${bookingId}/pdf` : "";

  const pdfButtons = booking
    ? [
        {
          key: "student-en",
          label: "PDF student EN",
          file: studentFile,
          onClick: () => downloadPdf(documents.student_pdf_en || `${basePdfPath}/student?lang=en`, studentFile),
        },
        {
          key: "student-ar",
          label: "PDF student AR",
          file: studentFile,
          onClick: () => downloadPdf(documents.student_pdf_ar || `${basePdfPath}/student?lang=ar`, studentFile),
        },
        {
          key: "student-no-discount-en",
          label: "PDF student no discount EN",
          file: studentNoDiscountFile,
          onClick: () =>
            downloadPdf(
              documents.student_no_discount_pdf_en || `${basePdfPath}/student-no-discount?lang=en`,
              studentNoDiscountFile,
            ),
        },
        {
          key: "student-no-discount-ar",
          label: "PDF student no discount AR",
          file: studentNoDiscountFile,
          onClick: () =>
            downloadPdf(
              documents.student_no_discount_pdf_ar || `${basePdfPath}/student-no-discount?lang=ar`,
              studentNoDiscountFile,
            ),
        },
        {
          key: "school-en",
          label: "PDF school EN",
          file: schoolFile,
          onClick: () => downloadPdf(documents.school_pdf_en || `${basePdfPath}/school?lang=en`, schoolFile),
        },
        {
          key: "school-ar",
          label: "PDF school AR",
          file: schoolFile,
          onClick: () => downloadPdf(documents.school_pdf_ar || `${basePdfPath}/school?lang=ar`, schoolFile),
        },
      ]
    : [];

  return (
    <div className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      {bookings.length > 1 ? (
        <label className={`block space-y-1 text-sm ${align}`}>
          <span className="text-slate-600">{followLoc("choose_booking", "Booking")}</span>
          <select
            value={selectedKey}
            onChange={(e) => {
              setSelectedKeyOverride(e.target.value);
              setStatus("");
              setNote("");
              setPdfError("");
            }}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
          >
            {bookings.map((b) => (
              <option key={bookingKey(b)} value={bookingKey(b)}>
                {b.reference_no}
                {b.school_name ? ` — ${b.school_name}` : ""}
                {b.status ? ` (${bookingStatusLabel(b.status)})` : ""}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {loading ? <div className="h-24 animate-pulse rounded-2xl bg-slate-100" /> : null}

      {!loading && (error || !booking) ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loc("error_detail", "Unable to load booking.")}
        </div>
      ) : null}

      {!loading && booking ? (
        <>
          <div className={`flex flex-wrap items-start justify-between gap-3 ${align}`}>
            <div>
              <p className="text-base font-medium text-slate-900">{booking.reference_no}</p>
              <p className="mt-0.5 text-sm text-slate-500">
                {[
                  booking.contact_name || detail?.student_name,
                  detail?.school_name || selectedSummary?.school_name,
                  detail?.city_name || selectedSummary?.city_name,
                ]
                  .filter(Boolean)
                  .join(" - ") || "—"}
              </p>
            </div>
            <span className="text-xs font-medium text-slate-700">
              {booking.status_label || labelFor(booking.status)}
            </span>
          </div>

          <dl className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${align}`}>
            <div>
              <dt className="text-xs text-slate-400">{loc("total", "Total")}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {formatAmount(booking.total_amount)} {booking.display_currency}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">{loc("type", "Type")}</dt>
              <dd className="mt-1 text-sm text-slate-800">
                {[
                  detail?.course_name || selectedSummary?.course_name,
                  detail?.course_type_name || detail?.course_type_ar_name,
                ]
                  .filter(Boolean)
                  .join(" - ") || selectedSummary?.type || apiType || "—"}
              </dd>
            </div>
            {detail?.weeks || selectedSummary?.weeks ? (
              <div>
                <dt className="text-xs text-slate-400">{loc("weeks", "Weeks")}</dt>
                <dd className="mt-1 text-sm text-slate-800">{detail?.weeks ?? selectedSummary?.weeks}</dd>
              </div>
            ) : null}
            {detail?.start_date || selectedSummary?.start_date ? (
              <div>
                <dt className="text-xs text-slate-400">{followLoc("start_date", "Start date")}</dt>
                <dd className="mt-1 text-sm text-slate-800">
                  {detail?.start_date || selectedSummary?.start_date}
                </dd>
              </div>
            ) : null}
          </dl>

          {(displayDetail?.fee_lines?.length || displayDetail?.discount_lines?.length) ? (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                {loc("pricing_breakdown", "Pricing breakdown")}
              </p>
              {(displayDetail.fee_lines || []).map((line) => (
                <div key={line.key || line.label} className="flex justify-between gap-4 text-slate-700">
                  <span>
                    {line.label}
                    {(line.waived || line.free_with_discount) ? (
                      <span className="font-semibold text-emerald-600">
                        {" "}({loc("free_with_discount", "Free with discount")})
                      </span>
                    ) : null}
                    {line.detail ? (
                      <span className="mt-0.5 block text-xs font-normal text-slate-500">{line.detail}</span>
                    ) : null}
                  </span>
                  <span className={`shrink-0 font-medium ${(line.waived || line.free_with_discount) ? "text-slate-400 line-through" : ""}`}>
                    {formatAmount(line.amount)} {detail.display_currency || booking.display_currency}
                  </span>
                </div>
              ))}
              {(displayDetail.discount_lines || [])
                .filter((line) => !line.is_summary)
                .filter((line) => !["pickup", "material_books", "accommodation"].includes(line.freeFor))
                .map((line) => (
                  <div key={line.key || line.label} className="flex justify-between gap-4 text-emerald-700">
                    <span>{line.label}</span>
                    <span className="shrink-0 font-medium">
                      {formatAmount(line.amount)} {detail.display_currency || booking.display_currency}
                    </span>
                  </div>
                ))}
            </div>
          ) : null}

          <div>
            <p className={`mb-2 text-sm font-medium text-slate-800 ${align}`}>
              {loc("documents", "Documents & PDFs")}
            </p>
            <div className="flex flex-wrap gap-2">
              {pdfButtons.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  disabled={!!downloading}
                  onClick={item.onClick}
                  className="rounded-full border border-[#1277BE] bg-white px-3 py-1.5 text-xs font-medium text-[#1277BE] hover:bg-sky-50 disabled:opacity-60"
                >
                  {downloading === item.file ? loc("downloading", "Downloading...") : item.label}
                </button>
              ))}
            </div>
            {pdfError ? <p className="mt-2 text-sm text-red-600">{pdfError}</p> : null}
          </div>

          {allowedTransitions.length ? (
            <form onSubmit={handleStatusUpdate} className="space-y-3 border-t border-slate-200 pt-4">
              <p className={`text-sm font-medium text-slate-800 ${align}`}>
                {loc("update_status", "Update booking status")}
              </p>
              <p className={`text-xs text-slate-500 ${align}`}>
                {followLoc(
                  "booking_status_hint",
                  "Routine status advances with the ops checklist. Use this mainly to reject a booking.",
                )}
              </p>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
              >
                <option value="">{loc("choose_status", "Choose new status")}</option>
                {allowedTransitions.map((value) => (
                  <option key={value} value={value}>
                    {labelFor(value)}
                  </option>
                ))}
              </select>
              {status === "paid" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder={loc("payment_reference", "Payment reference / transaction ID")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
                  />
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
                  >
                    <option value="bank_transfer">{loc("payment_bank", "Bank transfer")}</option>
                    <option value="card">{loc("payment_card", "Card")}</option>
                    <option value="cash">{loc("payment_cash", "Cash")}</option>
                  </select>
                </div>
              ) : null}
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={loc("status_note", "Optional note for status history")}
                rows={2}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={saving || !status}
                className="rounded-full bg-[#1277BE] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? loc("saving", "Saving...") : loc("save_status", "Save status")}
              </button>
            </form>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
