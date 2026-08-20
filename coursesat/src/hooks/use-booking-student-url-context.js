"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { appendAgentBookingParams, readActiveStashedAgentBookingStudent } from "@/lib/agent-booking-context";
import {
  appendCounselorBookingParams,
  calculateAgeFromBirthDate,
  mapAgeToAccAge,
  readActiveStashedCounselorBookingStudent,
} from "@/lib/counselor-booking-context";

function parseOptionalInt(value) {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function resolveAccAgeFromStash(stashed) {
  if (!stashed) return null;
  if (stashed.acc_age != null) return Number(stashed.acc_age);
  return mapAgeToAccAge(calculateAgeFromBirthDate(stashed.birth_date));
}

function resolveBookingStudentContext(searchParams) {
  const counselorStash = readActiveStashedCounselorBookingStudent();
  const agentStash = readActiveStashedAgentBookingStudent();

  const studentUserId =
    parseOptionalInt(searchParams.get("student_user_id"))
    ?? counselorStash?.student_user_id
    ?? agentStash?.student_user_id
    ?? null;

  const agentStudentId =
    parseOptionalInt(searchParams.get("agent_student_id"))
    ?? agentStash?.agent_student_id
    ?? null;

  const accAge =
    parseOptionalInt(searchParams.get("acc_age"))
    ?? resolveAccAgeFromStash(counselorStash)
    ?? resolveAccAgeFromStash(agentStash);

  return { studentUserId, agentStudentId, accAge };
}

/** Merges counselor/agent booking params from the URL with session stash and keeps the URL in sync. */
export function useBookingStudentUrlContext() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const context = useMemo(
    () => resolveBookingStudentContext(searchParams),
    [searchParams],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(searchParams.toString());
    const before = params.toString();

    appendCounselorBookingParams(params, searchParams);
    appendAgentBookingParams(params, searchParams);

    if (params.toString() === before) return;

    const nextUrl = `${pathname}?${params.toString()}`;
    window.history.replaceState(window.history.state, "", nextUrl);
  }, [pathname, searchParams]);

  return context;
}
