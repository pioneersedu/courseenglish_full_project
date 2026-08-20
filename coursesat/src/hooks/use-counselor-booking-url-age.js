"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

import { getStoredAuthToken } from "@/lib/auth";
import {
  calculateAgeFromBirthDate,
  extractAccAgeFromStudent,
  mapAgeToAccAge,
  readStashedCounselorBookingStudent,
  stashCounselorBookingStudent,
} from "@/lib/counselor-booking-context";
import { fetchCounselorJson } from "@/lib/counselor-api";

/** Ensures acc_age is present in the URL when booking for a counsellor student. */
export function useCounselorBookingUrlAge() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const studentUserId = searchParams.get("student_user_id");
    if (!studentUserId || searchParams.get("acc_age")) {
      return undefined;
    }

    const studentId = Number(studentUserId);
    if (!studentId) {
      return undefined;
    }

    const applyAccAge = (accAge) => {
      if (accAge == null) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set("acc_age", String(accAge));
      const nextUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    };

    const stashed = readStashedCounselorBookingStudent(studentId);
    const stashedAge =
      stashed?.acc_age ??
      mapAgeToAccAge(calculateAgeFromBirthDate(stashed?.birth_date));

    if (stashedAge != null) {
      applyAccAge(stashedAge);
      return undefined;
    }

    if (!getStoredAuthToken()) {
      return undefined;
    }

    let active = true;

    fetchCounselorJson(`/counselor/students/${studentId}`)
      .then((response) => {
        if (!active) return;
        const student = response?.data?.student ?? response?.data ?? null;
        const accAge = extractAccAgeFromStudent(student);
        if (accAge == null || !student) return;

        stashCounselorBookingStudent(student);
        applyAccAge(accAge);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [searchParams]);
}
