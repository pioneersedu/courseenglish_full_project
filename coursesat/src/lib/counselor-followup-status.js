import { formatKsaDate, formatKsaDateTime, formatKsaYmd, ksaDiffCalendarDaysFromToday, ksaTodayYmd } from "@/lib/ksa-time";

export const FOLLOWUP_STATUSES = [
  "sent_quotes_ask_choose_pay_initial_fg",
  "confirm_booking_price_accommodation",
  "ask_initial_or_full_pay",
  "confirm_initial_pay_to_school",
  "ask_team_confirmation_or_visa",
  "ask_got_visa",
  "ask_full_pay_or_final_fg",
  "ask_student_flight_details",
  "confirm_full_pay_to_school",
  "request_final_accommodation",
  "arrange_pickup",
  "ask_student_started",
  "pay_to_student",
  "ask_want_to_extend",
  "completed",
  "finished_or_stopped",
  "lost_or_changed_agent",
];

/** Sponsored: pickup, then Final FG, then flight + final accommodation. */
export const FOLLOWUP_STATUSES_SPONSORED = [
  "sent_quotes_ask_choose_pay_initial_fg",
  "confirm_booking_price_accommodation",
  "ask_initial_or_full_pay",
  "confirm_initial_pay_to_school",
  "ask_team_confirmation_or_visa",
  "ask_got_visa",
  "arrange_pickup",
  "ask_full_pay_or_final_fg",
  "ask_student_flight_details",
  "confirm_full_pay_to_school",
  "request_final_accommodation",
  "ask_student_started",
  "pay_to_student",
  "ask_want_to_extend",
  "completed",
  "finished_or_stopped",
  "lost_or_changed_agent",
];

export function followupStatusesForType(studentType) {
  return studentType === "sponsored" ? FOLLOWUP_STATUSES_SPONSORED : FOLLOWUP_STATUSES;
}

export const FOLLOWUP_MANUAL_STATUSES = ["finished_or_stopped", "lost_or_changed_agent"];

export const FOLLOWUP_STATUS_LABELS = {
  sent_quotes_ask_choose_pay_initial_fg: "Sent quotes - Ask choose",
  confirm_booking_price_accommodation: "Confirm Price & Accommodation & Get Invoices",
  ask_initial_or_full_pay: "Ask Initial/Full Pay",
  confirm_initial_pay_to_school: "Confirm Initial Pay paid to school?",
  ask_team_confirmation_or_visa: "Ask team for confirmation / visa letter",
  ask_got_visa: "Ask Got Visa?",
  ask_full_pay_or_final_fg: "Ask for Full Pay",
  ask_student_flight_details: "Ask Student for Flight Details",
  confirm_full_pay_to_school: "Confirm Full Pay paid to school?",
  request_final_accommodation: "Request FINAL Accommodation details From Team",
  arrange_pickup: "Arrange Pickup",
  ask_student_started: "Ask student started?",
  pay_to_student: "Pay to student",
  ask_want_to_extend: "Ask want to extend?",
  completed: "Completed",
  finished_or_stopped: "Finished or stopped",
  lost_or_changed_agent: "Lost or changed agent",
};

export const FOLLOWUP_STATUS_LABELS_SPONSORED = {
  ...FOLLOWUP_STATUS_LABELS,
  ask_initial_or_full_pay: "Ask Initial/Full FG",
  confirm_initial_pay_to_school: "Confirm Initial FG paid to school?",
  ask_full_pay_or_final_fg: "Ask for Final FG",
  confirm_full_pay_to_school: "Confirm Final FG paid to school?",
};

export function followupStatusLabelsForType(studentType) {
  return studentType === "sponsored"
    ? FOLLOWUP_STATUS_LABELS_SPONSORED
    : FOLLOWUP_STATUS_LABELS;
}

const YES_NO_NEED_OPTS = [
  { value: "yes", label: "Yes" },
  { value: "no_need", label: "No need" },
];

const YES_NO_OPTS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const YES_ONLY_OPTS = [{ value: "yes", label: "Yes" }];

const WANT_TO_EXTEND_OPTS = [
  { value: "yes", label: "Yes" },
  { value: "ask_later", label: "Ask later" },
  { value: "no", label: "No" },
];

/** Self-funded checklist (Full Pay before pickup follow-up). */
export const FOLLOWUP_CHECKLIST = [
  {
    field: "student_picked_quote",
    label: "Student picked a quote?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "confirmed_price_accommodation",
    label: "Confirmed Price & Accom & Got Invoices?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "sent_initial_pay_to_team",
    label: "Ask Initial/Full Pay",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "confirm_initial_pay_to_school",
    label: "Confirm Initial Pay paid to school?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "sent_confirmation_visa_to_student",
    label: "Sent Confirmation / Visa letter to Student?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "sent_visa_to_school",
    label: "Confirm Visa sent to School?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "sent_full_pay_to_team",
    label: "Sent Full Pay to team?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "sent_flight_details_to_school",
    label: "Sent Flight Details to School?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "confirm_full_pay_to_school",
    label: "Confirm Full Pay paid to school?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "sent_final_accommodation_to_student",
    label: "Sent FINAL details of Accommodation to Student?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "pickup_followup_2_days_before",
    label: "Follow up 2 days before travel that Pickup still confirmed?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "student_started",
    label: "Student Started?",
    options: YES_ONLY_OPTS,
    doneValues: ["yes"],
  },
  {
    field: "paid_to_student",
    label: "Paid to student?",
    options: YES_NO_NEED_OPTS,
    doneValues: ["yes", "no_need"],
  },
  {
    field: "want_to_extend",
    label: "Want to extend?",
    options: WANT_TO_EXTEND_OPTS,
    doneValues: ["yes", "ask_later", "no"],
  },
];

/** Sponsored field labels (same field keys; Final FG wording). */
const SPONSORED_LABELS = {
  sent_initial_pay_to_team: "Ask Initial/Full FG",
  confirm_initial_pay_to_school: "Confirm Initial FG paid to school?",
  sent_full_pay_to_team: "Sent Final FG to team?",
  confirm_full_pay_to_school: "Confirm Final FG paid to school?",
};

/** Sponsored order: Final FG after pickup follow-up. */
const SPONSORED_FIELD_ORDER = [
  "student_picked_quote",
  "confirmed_price_accommodation",
  "sent_initial_pay_to_team",
  "confirm_initial_pay_to_school",
  "sent_confirmation_visa_to_student",
  "sent_visa_to_school",
  "pickup_followup_2_days_before",
  "sent_full_pay_to_team",
  "sent_flight_details_to_school",
  "confirm_full_pay_to_school",
  "sent_final_accommodation_to_student",
  "student_started",
  "paid_to_student",
  "want_to_extend",
];

/**
 * Checklist items for the given student type (labels + gating order).
 * Same DB fields; sponsored Final FG comes after pickup follow-up.
 */
export function getFollowupChecklist(studentType) {
  const byField = Object.fromEntries(FOLLOWUP_CHECKLIST.map((item) => [item.field, item]));

  if (studentType !== "sponsored") {
    return FOLLOWUP_CHECKLIST.map((item) => ({ ...item, options: [...item.options] }));
  }

  return SPONSORED_FIELD_ORDER.map((field) => {
    const base = byField[field];
    return {
      ...base,
      label: SPONSORED_LABELS[field] || base.label,
      options: [...base.options],
    };
  });
}

export const FOLLOWUP_STATUS_COLORS = {
  sent_quotes_ask_choose_pay_initial_fg: "bg-yellow-100 text-yellow-800",
  confirm_booking_price_accommodation: "bg-lime-100 text-lime-800",
  ask_initial_or_full_pay: "bg-yellow-100 text-yellow-900",
  confirm_initial_pay_to_school: "bg-amber-100 text-amber-800",
  ask_team_confirmation_or_visa: "bg-orange-100 text-orange-800",
  ask_got_visa: "bg-emerald-100 text-emerald-800",
  ask_full_pay_or_final_fg: "bg-purple-100 text-purple-800",
  ask_student_flight_details: "bg-sky-100 text-sky-800",
  confirm_full_pay_to_school: "bg-violet-100 text-violet-800",
  request_final_accommodation: "bg-teal-100 text-teal-800",
  arrange_pickup: "bg-blue-100 text-blue-800",
  ask_student_started: "bg-red-100 text-red-800",
  pay_to_student: "bg-green-100 text-green-800",
  ask_want_to_extend: "bg-orange-100 text-orange-800",
  completed: "bg-green-100 text-green-800",
  finished_or_stopped: "bg-orange-100 text-orange-800",
  lost_or_changed_agent: "bg-red-100 text-red-800",
};

/** Text-only status colors for compact index tables (no background). */
export const FOLLOWUP_STATUS_TEXT_COLORS = {
  sent_quotes_ask_choose_pay_initial_fg: "text-yellow-700",
  confirm_booking_price_accommodation: "text-lime-700",
  ask_initial_or_full_pay: "text-yellow-800",
  confirm_initial_pay_to_school: "text-amber-700",
  ask_team_confirmation_or_visa: "text-orange-700",
  ask_got_visa: "text-emerald-700",
  ask_full_pay_or_final_fg: "text-purple-700",
  ask_student_flight_details: "text-sky-700",
  confirm_full_pay_to_school: "text-violet-700",
  request_final_accommodation: "text-teal-700",
  arrange_pickup: "text-blue-700",
  ask_student_started: "text-red-700",
  pay_to_student: "text-green-700",
  ask_want_to_extend: "text-orange-700",
  completed: "text-green-700",
  finished_or_stopped: "text-orange-700",
  lost_or_changed_agent: "text-red-700",
};

/** Active checklist card border — same hues as FOLLOWUP_STATUS_TEXT_COLORS (static classes for Tailwind). */
export const FOLLOWUP_STATUS_BORDER_COLORS = {
  sent_quotes_ask_choose_pay_initial_fg: "border-yellow-700",
  confirm_booking_price_accommodation: "border-lime-700",
  ask_initial_or_full_pay: "border-yellow-800",
  confirm_initial_pay_to_school: "border-amber-700",
  ask_team_confirmation_or_visa: "border-orange-700",
  ask_got_visa: "border-emerald-700",
  ask_full_pay_or_final_fg: "border-purple-700",
  ask_student_flight_details: "border-sky-700",
  confirm_full_pay_to_school: "border-violet-700",
  request_final_accommodation: "border-teal-700",
  arrange_pickup: "border-blue-700",
  ask_student_started: "border-red-700",
  pay_to_student: "border-green-700",
  ask_want_to_extend: "border-orange-700",
  completed: "border-green-700",
  finished_or_stopped: "border-orange-700",
  lost_or_changed_agent: "border-red-700",
};

/** Selected Yes / No need pill — match status text hue. */
export const FOLLOWUP_STATUS_SELECTED_OPTION_COLORS = {
  sent_quotes_ask_choose_pay_initial_fg: "border-yellow-700 bg-yellow-50 text-yellow-700",
  confirm_booking_price_accommodation: "border-lime-700 bg-lime-50 text-lime-700",
  ask_initial_or_full_pay: "border-yellow-800 bg-yellow-50 text-yellow-800",
  confirm_initial_pay_to_school: "border-amber-700 bg-amber-50 text-amber-700",
  ask_team_confirmation_or_visa: "border-orange-700 bg-orange-50 text-orange-700",
  ask_got_visa: "border-emerald-700 bg-emerald-50 text-emerald-700",
  ask_full_pay_or_final_fg: "border-purple-700 bg-purple-50 text-purple-700",
  ask_student_flight_details: "border-sky-700 bg-sky-50 text-sky-700",
  confirm_full_pay_to_school: "border-violet-700 bg-violet-50 text-violet-700",
  request_final_accommodation: "border-teal-700 bg-teal-50 text-teal-700",
  arrange_pickup: "border-blue-700 bg-blue-50 text-blue-700",
  ask_student_started: "border-red-700 bg-red-50 text-red-700",
  pay_to_student: "border-green-700 bg-green-50 text-green-700",
  ask_want_to_extend: "border-orange-700 bg-orange-50 text-orange-700",
  completed: "border-green-700 bg-green-50 text-green-700",
  finished_or_stopped: "border-orange-700 bg-orange-50 text-orange-700",
  lost_or_changed_agent: "border-red-700 bg-red-50 text-red-700",
};

export function isChecklistStepDone(fieldConfig, value) {
  if (!value) return false;
  return (fieldConfig.doneValues || []).includes(value);
}

/** Field at index is editable only when all previous steps are done. */
export function isChecklistFieldEnabled(checklist, formValues, index) {
  for (let i = 0; i < index; i += 1) {
    const prev = checklist[i];
    if (!isChecklistStepDone(prev, formValues[prev.field])) return false;
  }
  return true;
}

export const STUDENT_TYPES = [
  { value: "self_funded", label: "Self-funded" },
  { value: "sponsored", label: "Sponsored" },
];

export const LEADS_OPTIONS = [
  { value: "hot", label: "Hot" },
  { value: "warm", label: "Warm" },
  { value: "cold", label: "Cold" },
];

export const STUDENT_TYPE_SHORT = {
  self_funded: "sF",
  sponsored: "sP",
};

export function studentTypeShort(type) {
  return STUDENT_TYPE_SHORT[type] || type || "—";
}

export function studentTypeLabel(type) {
  const found = STUDENT_TYPES.find((item) => item.value === type);
  return found?.label || type || "—";
}

export function leadsLabel(value) {
  const found = LEADS_OPTIONS.find((item) => item.value === value);
  return found?.label || value || "Hot";
}

export function leadsOptionClass(value) {
  switch (value) {
    case "hot":
      return "border-red-200 bg-red-50 text-red-700";
    case "warm":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "cold":
      return "border-sky-200 bg-sky-50 text-sky-800";
    default:
      return "border-slate-200 bg-white text-slate-800";
  }
}

export const TRI_STATES = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "no_need", label: "No need" },
];

export const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export function followupStatusLabel(status, labels = {}, studentType) {
  if (studentType) {
    const typed = followupStatusLabelsForType(studentType);
    return typed[status] || labels?.[status] || status?.replace(/_/g, " ") || "—";
  }
  return labels?.[status] || FOLLOWUP_STATUS_LABELS[status] || status?.replace(/_/g, " ") || "—";
}

export function followupStatusClass(status) {
  return FOLLOWUP_STATUS_COLORS[status] || "bg-slate-100 text-slate-700";
}

export function followupStatusTextClass(status) {
  return FOLLOWUP_STATUS_TEXT_COLORS[status] || "text-slate-700";
}

export function followupStatusBorderClass(status) {
  return FOLLOWUP_STATUS_BORDER_COLORS[status] || "border-slate-700";
}

export function followupStatusSelectedOptionClass(status) {
  return (
    FOLLOWUP_STATUS_SELECTED_OPTION_COLORS[status] ||
    "border-slate-600 bg-slate-50 text-slate-600"
  );
}

/**
 * Pipeline status whose color belongs to a checklist step
 * (the status while that step is / was the active question).
 */
export function checklistFieldStatusColorKey(field, studentType) {
  const sponsored = studentType === "sponsored";

  if (sponsored) {
    const map = {
      student_picked_quote: "sent_quotes_ask_choose_pay_initial_fg",
      confirmed_price_accommodation: "confirm_booking_price_accommodation",
      sent_initial_pay_to_team: "ask_initial_or_full_pay",
      confirm_initial_pay_to_school: "confirm_initial_pay_to_school",
      sent_confirmation_visa_to_student: "ask_team_confirmation_or_visa",
      sent_visa_to_school: "ask_got_visa",
      pickup_followup_2_days_before: "arrange_pickup",
      sent_full_pay_to_team: "ask_full_pay_or_final_fg",
      sent_flight_details_to_school: "ask_student_flight_details",
      confirm_full_pay_to_school: "confirm_full_pay_to_school",
      sent_final_accommodation_to_student: "request_final_accommodation",
      student_started: "ask_student_started",
      paid_to_student: "pay_to_student",
      want_to_extend: "ask_want_to_extend",
    };
    return map[field] || "sent_quotes_ask_choose_pay_initial_fg";
  }

  const map = {
    student_picked_quote: "sent_quotes_ask_choose_pay_initial_fg",
    confirmed_price_accommodation: "confirm_booking_price_accommodation",
    sent_initial_pay_to_team: "ask_initial_or_full_pay",
    confirm_initial_pay_to_school: "confirm_initial_pay_to_school",
    sent_confirmation_visa_to_student: "ask_team_confirmation_or_visa",
    sent_visa_to_school: "ask_got_visa",
    sent_full_pay_to_team: "ask_full_pay_or_final_fg",
    sent_flight_details_to_school: "ask_student_flight_details",
    confirm_full_pay_to_school: "confirm_full_pay_to_school",
    sent_final_accommodation_to_student: "request_final_accommodation",
    pickup_followup_2_days_before: "arrange_pickup",
    student_started: "ask_student_started",
    paid_to_student: "pay_to_student",
    want_to_extend: "ask_want_to_extend",
  };
  return map[field] || "sent_quotes_ask_choose_pay_initial_fg";
}

export function computeEndDate(startDate, weeks) {
  if (!startDate || weeks === null || weeks === undefined || weeks === "") return "";
  const startYmd = formatKsaYmd(startDate);
  if (!startYmd) return "";
  const w = Number(weeks);
  if (Number.isNaN(w)) return "";
  const [y, m, d] = startYmd.split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1, d + w * 7));
  const yy = end.getUTCFullYear();
  const mm = String(end.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(end.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function formatFollowupDate(value) {
  if (!value) return "—";
  const formatted = formatKsaDate(value);
  return formatted || "—";
}

/** True when date is within the next `withinDays` days in KSA (including today). */
export function isFollowupDateWithinDays(value, withinDays) {
  if (!value || withinDays == null) return false;
  const diffDays = ksaDiffCalendarDaysFromToday(value);
  if (diffDays == null) return false;
  return diffDays >= 0 && diffDays < withinDays;
}

/** True when date is within the next 14 days (including today). */
export function isFollowupDateWithinTwoWeeks(value) {
  return isFollowupDateWithinDays(value, 14);
}

/** True when date is within the next 28 days (including today). */
export function isFollowupDateWithinFourWeeks(value) {
  return isFollowupDateWithinDays(value, 28);
}

export function followupPeriodDateClass(value) {
  return isFollowupDateWithinTwoWeeks(value) ? "text-red-600 font-medium" : "text-slate-600";
}

export function formatFollowupDateTime(value) {
  if (!value) return "—";
  const formatted = formatKsaDateTime(value);
  return formatted || "—";
}

export { ksaTodayYmd };

/**
 * Last-update age color by leads:
 * - hot:  24h yellow, 48h red
 * - warm: 48h yellow, 72h red
 * - cold: 72h yellow, 1 week (168h) red
 */
export function followupUpdateAgeClass(value, leads = "hot") {
  if (!value) return "text-slate-600";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "text-slate-600";
  const hours = (Date.now() - d.getTime()) / (60 * 60 * 1000);
  const level = String(leads || "hot").toLowerCase();

  let yellowHours = 24;
  let redHours = 48;
  if (level === "warm") {
    yellowHours = 48;
    redHours = 72;
  } else if (level === "cold") {
    yellowHours = 72;
    redHours = 168;
  }

  if (hours >= redHours) return "text-red-600 font-medium";
  if (hours >= yellowHours) return "text-yellow-600 font-medium";
  return "text-slate-600";
}

export function followupOpsShort(value, label) {
  if (label) return label;
  if (!value) return "—";
  if (value === "yes") return "Yes";
  if (value === "no") return "No";
  if (value === "no_need") return "No need";
  return String(value).replace(/_/g, " ");
}
