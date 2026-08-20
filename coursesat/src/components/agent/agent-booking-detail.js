"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { useAgentApi } from "@/lib/agent-api";
import {
  BOOKING_STATUS_WORKFLOW,
  bookingStatusClass,
  bookingStatusLabel,
  workflowStepState,
} from "@/lib/counselor-booking-status";
import { formatKsaDateTime } from "@/lib/ksa-time";
import { enrichBookingDetail } from "@/lib/booking-discount-lines";

export default function AgentBookingDetail({ type, bookingId, studentId = null }) {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.agent.bookings.${key}`, fallback);
  const align = isRtl ? "text-right" : "text-left";

  const { data, loading, error } = useAgentApi(
    type && bookingId ? `/agent/bookings/${type}/${bookingId}` : null,
  );

  const booking = data?.data?.booking;
  const detail = data?.data?.detail;
  const statusLabels = data?.data?.status_labels || {};
  const events = data?.data?.events || [];

  const labelFor = (value) => bookingStatusLabel(value, statusLabels, loc);

  const formatAmount = (value) => formatMoneyAmount(value, 2);

  const displayDetail = useMemo(() => enrichBookingDetail(detail), [detail]);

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

  const backHref = studentId ? `/agent/students/${studentId}` : "/agent/students";

  return (
    <div className="space-y-6" dir={direction}>
      <button
        type="button"
        onClick={() => router.push(backHref)}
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
          {loc("status_workflow", "Booking status")}
        </h2>
        <div className={`overflow-x-auto ${align}`}>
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
        </div>
        <p className={`mt-3 text-xs text-slate-500 ${align}`}>
          {loc("status_readonly_hint", "Booking status is read-only for agents.")}
        </p>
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
                  {formatAmount(line.amount)} {displayDetail.display_currency || booking.display_currency}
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
                  {formatAmount(line.amount)} {displayDetail.display_currency || booking.display_currency}
                </span>
              </div>
            ))}
            <div className="mt-3 flex justify-between gap-4 border-t border-slate-100 pt-3 font-medium text-slate-900">
              <span>{loc("total", "Total")}</span>
              <span>
                {formatAmount(detail.total_amount ?? booking.total_amount)}{" "}
                {detail.display_currency || booking.display_currency}
              </span>
            </div>
          </div>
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
        href={backHref}
        className="inline-block text-sm font-medium text-[#1277BE] hover:underline"
      >
        {loc("back_to_student", "Back to student")}
      </Link>
    </div>
  );
}
