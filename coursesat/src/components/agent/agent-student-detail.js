"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import {
  buildAgentBookingStartUrl,
  stashAgentBookingStudent,
} from "@/lib/agent-booking-context";
import { useAgentApi } from "@/lib/agent-api";
import { formatBirthDateDisplay } from "@/lib/counselor-booking-context";
import { bookingStatusClass, bookingStatusLabel } from "@/lib/counselor-booking-status";
import { formatCurrency } from "@/lib/format";

function agentBookingStatusLabel(status, statusLabel, bookingLoc) {
  if (String(status || "").toLowerCase() === "pending") {
    return bookingLoc("status_pending_unconfirmed", "Student not confirmed yet");
  }
  return statusLabel || bookingStatusLabel(status, {}, bookingLoc);
}

function formatSchoolCity(booking, bookingLoc) {
  const school = booking.school_name || bookingLoc("online_course", "Online course");
  const city = booking.city_name?.trim();
  return city ? `${school} - ${city}` : school;
}

export default function AgentStudentDetail({ studentId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const scope = searchParams.get("scope") === "referrals" ? "referrals" : "my";
  const isReferralScope = scope === "referrals";
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.agent.students.${key}`, fallback);
  const bookingLoc = (key, fallback = "") => t(`pages.agent.bookings.${key}`, fallback);
  const align = isRtl ? "text-right" : "text-left";

  const { data, loading, error } = useAgentApi(
    studentId ? `/agent/students/${studentId}?scope=${scope}` : null,
  );

  const student = data?.data?.student;
  const bookings = data?.data?.bookings || [];
  const isReferral = isReferralScope || student?.kind === "referral" || student?.can_view_pii === false;

  if (loading) {
    return (
      <div className="space-y-4" dir={direction}>
        <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-40 animate-pulse rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700" dir={direction}>
        {loc("error_detail", "Unable to load student.")}
      </div>
    );
  }

  const bookingUrl = buildAgentBookingStartUrl(student);
  const dobLabel = formatBirthDateDisplay(student.birth_date, isRtl ? "ar" : "en");

  return (
    <div className="space-y-4 text-[12px]" dir={direction}>
      <div className={`flex flex-wrap items-center gap-3 ${align}`}>
        <button
          type="button"
          onClick={() => router.push("/agent/students")}
          className="text-sm font-medium text-[#1277BE] hover:underline"
        >
          {loc("back_to_list", "Back to students")}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className={`flex flex-col gap-3 md:flex-row md:items-start md:justify-between ${align}`}>
          <div>
            <h1 className="text-xl font-normal text-slate-900 md:text-2xl">{student.name}</h1>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              {!isReferral && student.email ? <span>{student.email}</span> : null}
              {!isReferral && student.phone ? <span>{student.phone}</span> : null}
              {dobLabel ? <span>{dobLabel}</span> : null}
              {student.country ? <span>{student.country}</span> : null}
              <span>
                {loc("bookings_count", "Bookings")}: {student.bookings_count ?? bookings.length}
              </span>
            </div>
          </div>
          {!isReferral ? (
            <Link
              href={bookingUrl}
              onClick={() => stashAgentBookingStudent(student)}
              className="inline-flex items-center justify-center rounded-full bg-[#1277BE] px-4 py-2 text-xs font-medium text-white hover:bg-[#0f649f]"
            >
              {loc("add_booking", "Add booking")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className={`mb-3 text-base font-medium text-slate-900 ${align}`}>
          {loc("student_bookings", "Student bookings")}
        </h2>

        {bookings.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_booking_id", "Booking ID")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_school", "School")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_tuition", "Total tuition fees")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_status", "Status")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_commission", "Commission")}</th>
                  {!isReferral ? (
                    <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_actions", "Actions")}</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={`${booking.type}-${booking.id}`} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className={`px-3 py-2.5 font-medium text-slate-900 ${align}`}>
                      {booking.reference_no}
                    </td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      {formatSchoolCity(booking, bookingLoc)}
                    </td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      {formatCurrency(
                        booking.tuition_total ?? booking.total_amount ?? 0,
                        booking.display_currency || "GBP",
                        language,
                      )}
                    </td>
                    <td className={`px-3 py-2.5 ${align}`}>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${bookingStatusClass(booking.status)}`}>
                        {agentBookingStatusLabel(booking.status, booking.status_label, bookingLoc)}
                      </span>
                    </td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      {booking.commission_amount != null
                        ? formatCurrency(
                            booking.commission_amount,
                            booking.commission_currency || "GBP",
                            language,
                          )
                        : "—"}
                    </td>
                    {!isReferral ? (
                      <td className={`px-3 py-2.5 ${align}`}>
                        <Link
                          href={`/agent/bookings/${booking.type}/${booking.id}?student_id=${studentId}`}
                          className="inline-flex items-center justify-center rounded-full border border-slate-300 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-white"
                        >
                          {loc("view", "View")}
                        </Link>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`text-sm text-slate-500 ${align}`}>{loc("no_bookings", "No bookings yet for this student.")}</p>
        )}
      </div>
    </div>
  );
}
