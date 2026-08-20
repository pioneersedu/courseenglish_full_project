import {
  extractAccAgeFromStudent,
  resolveStudentAccAge,
} from "@/lib/counselor-booking-context";

const AGENT_BOOKING_STUDENT_KEY = "agent_booking_student";

export function stashAgentBookingStudent(student) {
  if (typeof window === "undefined") return;

  const isReferral = student?.kind === "referral";
  const agentStudentId = isReferral ? null : student?.id;
  const studentUserId = student?.student_user_id ?? (isReferral ? student?.id : null);

  if ((agentStudentId == null || agentStudentId === "") && (studentUserId == null || studentUserId === "")) {
    return;
  }

  const accAge = resolveStudentAccAge(student);
  sessionStorage.setItem(
    AGENT_BOOKING_STUDENT_KEY,
    JSON.stringify({
      kind: isReferral ? "referral" : "managed",
      agent_student_id: agentStudentId != null ? Number(agentStudentId) : null,
      student_user_id: studentUserId != null ? Number(studentUserId) : null,
      birth_date: student?.birth_date ?? null,
      acc_age: accAge,
    }),
  );
}

export function readStashedAgentBookingStudent(agentStudentId, studentUserId = null) {
  if (typeof window === "undefined") return null;

  try {
    const parsed = readActiveStashedAgentBookingStudent();
    if (!parsed) return null;

    if (agentStudentId != null && Number(parsed?.agent_student_id) === Number(agentStudentId)) {
      return parsed;
    }

    if (
      studentUserId != null
      && parsed?.student_user_id != null
      && Number(parsed.student_user_id) === Number(studentUserId)
    ) {
      return parsed;
    }

    return null;
  } catch {
    return null;
  }
}

/** Latest agent booking student from session (single active flow). */
export function readActiveStashedAgentBookingStudent() {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(AGENT_BOOKING_STUDENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function appendAgentBookingParams(params, sourceSearchParams = null) {
  if (!params) return;

  let agentStudentId = sourceSearchParams?.get?.("agent_student_id") ?? null;
  let studentUserId = sourceSearchParams?.get?.("student_user_id") ?? null;
  let accAge = sourceSearchParams?.get?.("acc_age") ?? null;

  if (!agentStudentId || !studentUserId || !accAge) {
    const stashed = readActiveStashedAgentBookingStudent();
    if (!agentStudentId && stashed?.agent_student_id != null) {
      agentStudentId = String(stashed.agent_student_id);
    }
    if (!studentUserId && stashed?.student_user_id != null) {
      studentUserId = String(stashed.student_user_id);
    }
    if (!accAge) {
      const derived = stashed?.acc_age;
      if (derived != null) {
        accAge = String(derived);
      }
    }
  }

  if (agentStudentId) params.set("agent_student_id", agentStudentId);
  if (studentUserId) params.set("student_user_id", studentUserId);
  if (accAge != null && accAge !== "") params.set("acc_age", accAge);
}

export function buildAgentBookingStartUrl(student) {
  const params = new URLSearchParams();
  const isReferral = student?.kind === "referral";

  if (isReferral) {
    const studentUserId = student?.student_user_id ?? student?.id;
    if (studentUserId != null && studentUserId !== "") {
      params.set("student_user_id", String(studentUserId));
    }
  } else if (student?.id != null && student.id !== "") {
    params.set("agent_student_id", String(student.id));
    if (student?.student_user_id != null && student.student_user_id !== "") {
      params.set("student_user_id", String(student.student_user_id));
    }
  }

  const accAge = resolveStudentAccAge(student);
  if (accAge != null) {
    params.set("acc_age", String(accAge));
  }

  const query = params.toString();
  return `/language-institutes${query ? `?${query}` : ""}`;
}

export function extractAgentStudentAccAge(response) {
  const student = response?.data?.student ?? response?.data ?? null;
  return extractAccAgeFromStudent(student);
}
