"use client";

import { useMemo } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useCounselorApi, useCounselorUser } from "@/lib/counselor-api";

export function useCounselorDashboard() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.counselor.dashboard.${key}`, fallback);
  const { user } = useCounselorUser();
  const { data: overviewData, loading: overviewLoading, error: overviewError } = useCounselorApi("/counselor/overview");
  const { data: counselorData } = useCounselorApi("/counselor/me");
  const { data: studentsData, loading: studentsLoading } = useCounselorApi("/counselor/students?per_page=5");

  const counselor = counselorData?.data || {};
  const overview = overviewData?.data || {};
  const students = studentsData?.data || [];
  const firstName = (user?.name || counselor?.name || "").trim().split(/\s+/)[0] || "—";

  const stats = useMemo(
    () => [
      {
        title: loc("students_total", "Total students"),
        value: overviewLoading ? "…" : (overview.student_count ?? students.length ?? "—"),
        hint: loc("assigned", "Assigned"),
      },
      {
        title: loc("bookings_total", "Total bookings"),
        value: overviewLoading ? "…" : (overview.bookings_total ?? "—"),
        hint: loc("all_statuses", "All statuses"),
      },
      {
        title: loc("pending_payments", "Pending payments"),
        value: overviewLoading ? "…" : (overview.pending_payments ?? "—"),
        hint: loc("confirmed", "Confirmed"),
      },
      {
        title: loc("pending_bookings", "Pending bookings"),
        value: overviewLoading ? "…" : (overview.status_counts?.pending ?? "—"),
        hint: loc("awaiting_action", "Awaiting action"),
      },
    ],
    [overview, overviewLoading, students.length, loc],
  );

  return {
    direction,
    isRtl,
    loc,
    user,
    counselor,
    students,
    firstName,
    stats,
    overviewError,
    studentsLoading,
  };
}
