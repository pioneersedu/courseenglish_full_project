export const BOOKING_STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800",
  confirmed_with_student: "bg-sky-100 text-sky-800",
  confirmed_with_school: "bg-indigo-100 text-indigo-800",
  ready_for_payment: "bg-violet-100 text-violet-800",
  paid: "bg-emerald-100 text-emerald-800",
  completed: "bg-slate-100 text-slate-800",
  cancelled: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
  confirmed: "bg-blue-100 text-blue-800",
};

export const BOOKING_STATUS_LABELS = {
  pending: "Pending",
  confirmed_with_student: "Confirmed with student",
  confirmed_with_school: "Confirmed with school",
  ready_for_payment: "Ready for payment",
  paid: "Paid",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  confirmed: "Confirmed (legacy)",
};

export function bookingStatusLabel(status, labels = {}, loc = null) {
  if (labels?.[status]) return labels[status];
  if (loc) {
    const key = `status_${status}`;
    const translated = loc(key, "");
    if (translated && translated !== key) return translated;
  }
  return BOOKING_STATUS_LABELS[status] || status?.replace(/_/g, " ") || "—";
}

export function bookingStatusClass(status) {
  return BOOKING_STATUS_COLORS[status] || "bg-slate-100 text-slate-700";
}

/** Confirmed with student or any later pipeline status (not rejected/cancelled). */
export function isConfirmedOrFurther(status) {
  const normalized = status === "confirmed" ? "confirmed_with_student" : status;
  return BOOKING_STATUS_WORKFLOW.indexOf(normalized) >= BOOKING_STATUS_WORKFLOW.indexOf("confirmed_with_student");
}

export const BOOKING_STATUS_FILTER_OPTIONS = [
  "pending",
  "confirmed_with_student",
  "confirmed_with_school",
  "ready_for_payment",
  "paid",
  "completed",
  "rejected",
  "cancelled",
];

/** Main counsellor workflow steps (shown in order on booking detail). */
export const BOOKING_STATUS_WORKFLOW = [
  "pending",
  "confirmed_with_student",
  "confirmed_with_school",
  "ready_for_payment",
  "paid",
  "completed",
];

export function workflowStepState(step, currentStatus) {
  const normalized =
    currentStatus === "confirmed" ? "confirmed_with_student" : currentStatus;

  if (step === normalized) return "current";
  if (["rejected", "cancelled"].includes(normalized)) return "blocked";

  const order = BOOKING_STATUS_WORKFLOW;
  const stepIndex = order.indexOf(step);
  const currentIndex = order.indexOf(normalized);

  if (currentIndex === -1) return "upcoming";
  if (stepIndex < currentIndex) return "done";
  if (stepIndex > currentIndex) return "upcoming";
  return "current";
}
