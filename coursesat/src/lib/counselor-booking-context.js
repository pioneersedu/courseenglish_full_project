import { fetchCounselorJson } from "@/lib/counselor-api";
import { formatKsaDate } from "@/lib/ksa-time";

const COUNSELOR_BOOKING_STUDENT_KEY = "counselor_booking_student";

/** Age bands used on institute accommodation pricing (matches AccommodationAgeModal). */
export function mapAgeToAccAge(age) {
  if (age == null || Number.isNaN(Number(age))) return null;
  const value = Number(age);
  if (value >= 18) return 18;
  if (value >= 17) return 17;
  return 16;
}

export function calculateAgeFromBirthDate(birthDate, refDate = new Date()) {
  if (!birthDate) return null;

  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;

  let age = refDate.getFullYear() - dob.getFullYear();
  const monthDiff = refDate.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

export function formatBirthDateDisplay(birthDate, locale = "en") {
  if (!birthDate) return null;
  const formatted = formatKsaDate(birthDate, locale);
  return formatted === "—" ? birthDate : formatted;
}

export function extractAccAgeFromStudent(student) {
  if (!student) return null;

  if (student.acc_age != null && student.acc_age !== "") {
    return mapAgeToAccAge(Number(student.acc_age));
  }

  return mapAgeToAccAge(calculateAgeFromBirthDate(student.birth_date));
}

export function resolveStudentAccAge(student) {
  return extractAccAgeFromStudent(student);
}

export function stashCounselorBookingStudent(student) {
  if (typeof window === "undefined") return;

  const studentId = student?.id ?? student?.student_user_id;
  if (studentId == null || studentId === "") return;

  const accAge = resolveStudentAccAge(student);
  sessionStorage.setItem(
    COUNSELOR_BOOKING_STUDENT_KEY,
    JSON.stringify({
      student_user_id: Number(studentId),
      birth_date: student?.birth_date ?? null,
      acc_age: accAge,
    }),
  );
}

export function readStashedCounselorBookingStudent(studentUserId) {
  if (typeof window === "undefined" || studentUserId == null) return null;

  try {
    const parsed = readActiveStashedCounselorBookingStudent();
    if (!parsed) return null;

    if (Number(parsed?.student_user_id) !== Number(studentUserId)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/** Latest counselor booking student from session (single active flow). */
export function readActiveStashedCounselorBookingStudent() {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(COUNSELOR_BOOKING_STUDENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function appendCounselorBookingParams(params, sourceSearchParams = null) {
  if (!params) return;

  let studentUserId = sourceSearchParams?.get?.("student_user_id") ?? null;
  let accAge = sourceSearchParams?.get?.("acc_age") ?? null;

  if (!studentUserId || !accAge) {
    const stashed = readActiveStashedCounselorBookingStudent();
    if (!studentUserId && stashed?.student_user_id != null) {
      studentUserId = String(stashed.student_user_id);
    }
    if (!accAge) {
      const derived =
        stashed?.acc_age ??
        mapAgeToAccAge(calculateAgeFromBirthDate(stashed?.birth_date));
      if (derived != null) {
        accAge = String(derived);
      }
    }
  }

  if (studentUserId) params.set("student_user_id", studentUserId);
  if (accAge != null && accAge !== "") params.set("acc_age", accAge);
}

export function buildCounselorBookingStartUrl(student) {
  const params = new URLSearchParams();
  const studentId = student?.id ?? student?.student_user_id;

  if (studentId != null && studentId !== "") {
    params.set("student_user_id", String(studentId));
  }

  const accAge = resolveStudentAccAge(student);
  if (accAge != null) {
    params.set("acc_age", String(accAge));
  }

  const query = params.toString();
  return `/language-institutes${query ? `?${query}` : ""}`;
}

export function readCounselorBookingParams(searchParams) {
  const studentUserId = searchParams?.get?.("student_user_id") ?? null;
  const accAgeRaw = searchParams?.get?.("acc_age");

  return {
    studentUserId: studentUserId ? Number(studentUserId) : null,
    accAge: accAgeRaw ? Number(accAgeRaw) : null,
  };
}

/**
 * After counselor creates a quote/booking, open that student's latest follow-up.
 * Falls back to the follow-ups list when none exists.
 */
export async function resolveCounselorFollowupPath(studentUserId) {
  const id = Number(studentUserId);
  if (!id) return "/counselor/followups";

  try {
    const res = await fetchCounselorJson(`/counselor/students/${id}`);
    const followupId =
      res?.data?.student?.latest_followup_id ??
      res?.data?.latest_followup_id ??
      null;
    if (followupId) {
      return `/counselor/followups/${followupId}`;
    }
  } catch {
    // Fall through to the list.
  }

  return "/counselor/followups";
}
