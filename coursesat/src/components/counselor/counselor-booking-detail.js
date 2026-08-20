"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import {
  buildSchoolInvoiceFilename,
  buildStudentInvoiceFilename,
  buildStudentNoDiscountInvoiceFilename,
} from "@/lib/booking-invoice";
import { downloadAuthFile } from "@/lib/download-auth-file";
import { fetchCounselorJson, useCounselorApi } from "@/lib/counselor-api";
import {
  BOOKING_STATUS_WORKFLOW,
  bookingStatusClass,
  bookingStatusLabel,
  workflowStepState,
} from "@/lib/counselor-booking-status";
import { formatMoneyAmount } from "@/lib/format";
import { formatKsaDateTime } from "@/lib/ksa-time";
import { enrichBookingDetail } from "@/lib/booking-discount-lines";

export default function CounselorBookingDetail({ type, bookingId }) {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.counselor.bookings.${key}`, fallback);
  const align = isRtl ? "text-right" : "text-left";

  const { data, loading, error, refetch } = useCounselorApi(
    type && bookingId ? `/counselor/bookings/${type}/${bookingId}` : null,
  );

  const booking = data?.data?.booking;
  const detail = data?.data?.detail;
  const documents = data?.data?.documents || {};
  const allowedTransitions = useMemo(() => {
    const raw = data?.data?.allowed_transitions || [];
    return [...new Set(raw)];
  }, [data?.data?.allowed_transitions]);
  const statusLabels = data?.data?.status_labels || {};
  const events = data?.data?.events || [];

  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [saveError, setSaveError] = useState("");
  const [pdfError, setPdfError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const labelFor = (value) => bookingStatusLabel(value, statusLabels, loc);

  const formatAmount = (value) => formatMoneyAmount(value, 2);

  const displayDetail = useMemo(() => enrichBookingDetail(detail), [detail]);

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
    if (!status) return;

    setSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      await fetchCounselorJson(`/counselor/bookings/${type}/${bookingId}/status`, {
        method: "POST",
        body: JSON.stringify({
          status,
          note: note || undefined,
          payment_reference: status === "paid" && paymentReference ? paymentReference : undefined,
          payment_method: status === "paid" ? paymentMethod : undefined,
        }),
      });
      setSaveSuccess(loc("status_updated", "Booking status updated."));
      setStatus("");
      setNote("");
      setPaymentReference("");
      await refetch();
    } catch (err) {
      setSaveError(err.message || loc("status_error", "Failed to update status."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-40 animate-pulse rounded-3xl bg-slate-100" dir={direction} />;
  }

  if (error || !booking) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700" dir={direction}>
        {loc("error_detail", "Unable to load booking.")}
      </div>
    );
  }

  const refSlug = booking.reference_no || "booking";
  const studentName = detail?.student_name || booking.contact_name || "student";
  const studentFile = buildStudentInvoiceFilename(studentName, refSlug);
  const studentNoDiscountFile = buildStudentNoDiscountInvoiceFilename(studentName, refSlug);
  const schoolFile = buildSchoolInvoiceFilename(refSlug);
  const basePdfPath = `/counselor/bookings/${type}/${bookingId}/pdf`;

  const pdfButtons = [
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
  ];

  return (
    <div className="space-y-6" dir={direction}>
      <button
        type="button"
        onClick={() => router.back()}
        className={`text-sm font-medium text-[#1277BE] hover:underline ${align}`}
      >
        {loc("back", "Back")}
      </button>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className={`flex flex-wrap items-start justify-between gap-4 ${align}`}>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{loc("eyebrow", "Bookings")}</p>
            <h1 className="mt-1 text-2xl font-normal text-slate-900">{booking.reference_no}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {booking.contact_name} • {booking.contact_email}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${bookingStatusClass(booking.status)}`}>
            {booking.status_label || labelFor(booking.status)}
          </span>
        </div>

        <dl className={`mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${align}`}>
          <div>
            <dt className="text-xs text-slate-400">{loc("total", "Total")}</dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {formatAmount(booking.total_amount)} {booking.display_currency}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">{loc("type", "Type")}</dt>
            <dd className="mt-1 text-sm text-slate-800">{type}</dd>
          </div>
          {detail?.school_name ? (
            <div>
              <dt className="text-xs text-slate-400">{loc("school", "School")}</dt>
              <dd className="mt-1 text-sm text-slate-800">{detail.school_name}</dd>
            </div>
          ) : null}
          {detail?.weeks ? (
            <div>
              <dt className="text-xs text-slate-400">{loc("weeks", "Weeks")}</dt>
              <dd className="mt-1 text-sm text-slate-800">{detail.weeks}</dd>
            </div>
          ) : null}
        </dl>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className={`mb-4 text-lg font-medium text-slate-900 ${align}`}>
          {loc("documents", "Documents & PDFs")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {pdfButtons.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={!!downloading}
              onClick={item.onClick}
              className="rounded-full border border-[#1277BE] px-4 py-2 text-sm font-medium text-[#1277BE] hover:bg-sky-50 disabled:opacity-60"
            >
              {downloading === item.file ? loc("downloading", "Downloading...") : item.label}
            </button>
          ))}
        </div>
        {pdfError ? <p className="mt-2 text-sm text-red-600">{pdfError}</p> : null}
      </div>

      {displayDetail?.fee_lines?.length || displayDetail?.discount_lines?.length ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className={`mb-4 text-lg font-medium text-slate-900 ${align}`}>
            {loc("pricing_breakdown", "Pricing breakdown")}
          </h2>
          <div className="space-y-2 text-sm">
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
            <div className="mt-3 flex justify-between gap-4 border-t border-slate-100 pt-3 font-medium text-slate-900">
              <span>{loc("total", "Total")}</span>
              <span>
                {formatAmount(displayDetail.final_price ?? displayDetail.total ?? detail.total_amount ?? booking.total_amount)}{" "}
                {detail.display_currency || booking.display_currency}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {allowedTransitions.length ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className={`mb-4 text-lg font-medium text-slate-900 ${align}`}>
            {loc("update_status", "Update booking status")}
          </h2>

          <div className={`mb-5 overflow-x-auto ${align}`}>
            <div className="flex min-w-max items-center gap-1 pb-1">
              {BOOKING_STATUS_WORKFLOW.map((step, index) => {
                const state = workflowStepState(step, booking.status);
                const isLast = index === BOOKING_STATUS_WORKFLOW.length - 1;

                return (
                  <div key={step} className="flex items-center">
                    <div
                      className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                        state === "current"
                          ? "bg-[#1277BE] text-white"
                          : state === "done"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {labelFor(step)}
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
            <p className="mt-2 text-xs text-slate-500">
              {loc("status_workflow_hint", "Select any status below to update this booking.")}
            </p>
          </div>

          <form className="space-y-3" onSubmit={handleStatusUpdate}>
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
              rows={3}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
            />
            {saveError ? <p className="text-sm text-red-600">{saveError}</p> : null}
            {saveSuccess ? <p className="text-sm text-emerald-600">{saveSuccess}</p> : null}
            <button
              type="submit"
              disabled={saving || !status}
              className="rounded-full bg-[#1277BE] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? loc("saving", "Saving...") : loc("save_status", "Save status")}
            </button>
          </form>
        </div>
      ) : null}

      {events.length ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className={`mb-4 text-lg font-medium text-slate-900 ${align}`}>
            {loc("status_history", "Status history")}
          </h2>
          <div className="space-y-3">
            {events.map((event) => (
              <div key={event.id} className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm">
                <p className="font-medium text-slate-800">
                  {event.old_status_label || labelFor(event.old_status) || "—"} →{" "}
                  {event.new_status_label || labelFor(event.new_status)}
                </p>
                {event.note ? <p className="mt-1 text-slate-500">{event.note}</p> : null}
                <p className="mt-1 text-xs text-slate-400">
                  {event.user_name || loc("system", "System")} •{" "}
                  {event.created_at ? formatKsaDateTime(event.created_at) : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Link
        href="/counselor/bookings"
        className="inline-block text-sm font-medium text-[#1277BE] hover:underline"
      >
        {loc("all_bookings", "All bookings")}
      </Link>
    </div>
  );
}
