"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

import { getStoredAuthToken } from "@/lib/auth";
import {
  calculateAgeFromBirthDate,
  mapAgeToAccAge,
} from "@/lib/counselor-booking-context";
import {
  extractAgentStudentAccAge,
  readStashedAgentBookingStudent,
  stashAgentBookingStudent,
} from "@/lib/agent-booking-context";
import { fetchAgentJson } from "@/lib/agent-api";

/** Ensures acc_age is present in the URL when booking for an agent student. */
export function useAgentBookingUrlAge() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const agentStudentId = searchParams.get("agent_student_id");
    const studentUserId = searchParams.get("student_user_id");

    if ((!agentStudentId && !studentUserId) || searchParams.get("acc_age")) {
      return undefined;
    }

    const applyAccAge = (accAge) => {
      if (accAge == null) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set("acc_age", String(accAge));
      const nextUrl = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    };

    const stashed = readStashedAgentBookingStudent(
      agentStudentId ? Number(agentStudentId) : null,
      studentUserId ? Number(studentUserId) : null,
    );
    const stashedAge =
      stashed?.acc_age ??
      mapAgeToAccAge(calculateAgeFromBirthDate(stashed?.birth_date));

    if (stashedAge != null) {
      applyAccAge(stashedAge);
      return undefined;
    }

    if (!getStoredAuthToken() || (!agentStudentId && !studentUserId)) {
      return undefined;
    }

    let active = true;

    const detailPath = agentStudentId
      ? `/agent/students/${agentStudentId}`
      : `/agent/students/${studentUserId}?scope=referrals`;

    fetchAgentJson(detailPath)
      .then((response) => {
        if (!active) return;
        const student = response?.data?.student ?? response?.data ?? null;
        const accAge = extractAgentStudentAccAge(response);
        if (accAge == null || !student) return;

        stashAgentBookingStudent(student);
        applyAccAge(accAge);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [searchParams]);
}
