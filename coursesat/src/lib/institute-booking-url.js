import { parseAddonCodesParam } from "@/lib/pioneers-discount";
import { appendReferralQuery } from "@/lib/referral";

export function formatInstituteQueryDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseInstituteQueryDate(dateString) {
  if (!dateString) return null;
  const [y, m, d] = String(dateString).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function buildInstituteSelectionQuery({
  courseId,
  weeks,
  accommodationId,
  pickupId,
  startDate,
  extras = [],
  accAge,
  addonCodes = [],
  studentUserId,
  agentStudentId,
  referralCode,
} = {}) {
  const params = new URLSearchParams();

  if (courseId != null && courseId !== "") params.set("course_id", String(courseId));
  if (weeks != null) params.set("weeks", String(weeks));
  if (accommodationId != null && accommodationId !== "") {
    params.set("accommodation_id", String(accommodationId));
  }
  if (pickupId != null && pickupId !== "") params.set("pickup_id", String(pickupId));
  if (startDate) params.set("start_date", startDate);
  if (extras?.length) params.set("extras", extras.join(","));
  if (accAge != null && accAge !== "") params.set("acc_age", String(accAge));
  if (addonCodes?.length) params.set("addon_codes", addonCodes.join(","));
  if (studentUserId != null && studentUserId !== "") {
    params.set("student_user_id", String(studentUserId));
  }
  if (agentStudentId != null && agentStudentId !== "") {
    params.set("agent_student_id", String(agentStudentId));
  }

  appendReferralQuery(params, referralCode);

  return params.toString();
}

export function buildInstituteDetailsUrl(slug, selections = {}) {
  const query = buildInstituteSelectionQuery(selections);
  return `/language-institutes/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`;
}

/** Pass course_id so multi-branch schools load the correct branch (matches listing card). */
export function buildInstituteDetailsApiPath(slug, courseId, studentUserId) {
  if (!slug) return null;

  const params = new URLSearchParams();
  if (courseId != null && courseId !== "") {
    params.set("course_id", String(courseId));
  }
  if (studentUserId != null && studentUserId !== "") {
    params.set("student_user_id", String(studentUserId));
  }

  const query = params.toString();
  const base = `/coursesat/language-institutes/${encodeURIComponent(slug)}`;
  return query ? `${base}?${query}` : base;
}

export function buildInstituteBookingUrl(slug, selections = {}) {
  const query = buildInstituteSelectionQuery(selections);
  return `/language-institutes/${encodeURIComponent(slug)}/booking${query ? `?${query}` : ""}`;
}

export function buildInstituteBookingCheckoutUrl(slug, selections = {}) {
  const query = buildInstituteSelectionQuery(selections);
  return `/language-institutes/${encodeURIComponent(slug)}/booking/checkout${query ? `?${query}` : ""}`;
}

export function readInstituteSelectionFromSearchParams(searchParams) {
  const extrasRaw = searchParams.get("extras");
  return {
    courseId: searchParams.get("course_id") ? Number(searchParams.get("course_id")) : null,
    weeks: searchParams.get("weeks") ? Number(searchParams.get("weeks")) : 12,
    accommodationId: searchParams.get("accommodation_id") || "no-acc",
    pickupId: searchParams.get("pickup_id") ? Number(searchParams.get("pickup_id")) : null,
    startDate: parseInstituteQueryDate(searchParams.get("start_date")),
    extras: extrasRaw ? extrasRaw.split(",").map(Number).filter(Boolean) : [],
    accAge: searchParams.get("acc_age") ? Number(searchParams.get("acc_age")) : null,
    addonCodes: parseAddonCodesParam(searchParams.get("addon_codes")),
    studentUserId: searchParams.get("student_user_id")
      ? Number(searchParams.get("student_user_id"))
      : null,
    agentStudentId: searchParams.get("agent_student_id")
      ? Number(searchParams.get("agent_student_id"))
      : null,
  };
}
