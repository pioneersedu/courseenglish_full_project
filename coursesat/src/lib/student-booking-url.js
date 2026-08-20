export function studentBookingDetailsPath(reference) {
  const ref = String(reference || "").trim();
  if (!ref) return "/student/bookings";
  return `/student/bookings/details/${encodeURIComponent(ref)}`;
}

export function bookingReference(item) {
  return item?.reference_no || item?.booking_id || (item?.id != null ? String(item.id) : "");
}
