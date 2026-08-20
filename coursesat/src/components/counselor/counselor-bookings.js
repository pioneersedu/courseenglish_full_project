"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useCounselorApi } from "@/lib/counselor-api";
import {
  BOOKING_STATUS_FILTER_OPTIONS,
  bookingStatusClass,
  bookingStatusLabel,
} from "@/lib/counselor-booking-status";

export default function CounselorBookings() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.counselor.bookings.${key}`, fallback);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("all");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (type && type !== "all") params.set("type", type === "language_course" ? "language" : "online");
    return `/counselor/bookings?${params.toString()}`;
  }, [page, search, status, type]);

  const { data, loading, error } = useCounselorApi(query);
  const bookings = data?.data || [];
  const totalPages = data?.meta?.last_page || 1;
  const align = isRtl ? "text-right" : "text-left";

  const typeLabel = (booking) => {
    if (booking.type === "online" || booking.type === "online_course") {
      return loc("type_online", "Online course");
    }
    return loc("type_language", "Language course");
  };

  return (
    <div className="space-y-3 text-[12px]" dir={direction}>
      <div className={`flex flex-col gap-2 md:flex-row md:items-center md:justify-between ${align}`}>
        <p className="text-[10px] font-normal uppercase tracking-[0.14em] text-slate-600">
          {loc("eyebrow", "Bookings")}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder={loc("search", "Search by reference or email")}
          className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-slate-300"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="">{loc("all_statuses", "All statuses")}</option>
          {BOOKING_STATUS_FILTER_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {bookingStatusLabel(value, {}, loc)}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="all">{loc("all_types", "All types")}</option>
          <option value="language_course">{loc("type_language", "Language course")}</option>
          <option value="online_course">{loc("type_online", "Online course")}</option>
        </select>
        {totalPages > 1 ? (
          <>
            <span className="text-xs text-slate-600">
              {loc("page", "Page")} {page} / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-full border border-slate-300 px-2.5 py-1 text-xs disabled:opacity-50"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                {loc("prev", "Prev")}
              </button>
              <button
                type="button"
                className="rounded-full border border-slate-300 px-2.5 py-1 text-xs disabled:opacity-50"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                {loc("next", "Next")}
              </button>
            </div>
          </>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {loc("error", "Failed to load bookings.")}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : bookings.length ? (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_reference", "Reference")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_student", "Student")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_school", "School / course")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_type", "Type")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_status", "Status")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_amount", "Amount")}</th>
                  <th className={`px-3 py-2.5 font-medium ${align}`}>{loc("col_actions", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={`${booking.type}-${booking.id}`} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className={`px-3 py-2.5 font-medium text-slate-900 ${align}`}>{booking.reference_no}</td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>{booking.contact_name || "—"}</td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      {booking.school_name || loc("online_course", "Online course")}
                    </td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{typeLabel(booking)}</span>
                    </td>
                    <td className={`px-3 py-2.5 ${align}`}>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${bookingStatusClass(booking.status)}`}>
                        {booking.status_label || bookingStatusLabel(booking.status, {}, loc)}
                      </span>
                    </td>
                    <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                      {booking.total_amount} {booking.display_currency}
                    </td>
                    <td className={`px-3 py-2.5 ${align}`}>
                      <Link
                        href={`/counselor/bookings/${booking.type}/${booking.id}`}
                        className="inline-flex items-center justify-center rounded-full border border-slate-300 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-white"
                      >
                        {loc("manage", "Manage")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {bookings.map((booking) => (
              <Link
                key={`${booking.type}-${booking.id}`}
                href={`/counselor/bookings/${booking.type}/${booking.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={align}>
                    <p className="font-medium text-slate-900">{booking.reference_no}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {booking.contact_name || "—"} • {booking.school_name || loc("online_course", "Online course")}
                    </p>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${bookingStatusClass(booking.status)}`}>
                    {booking.status_label || bookingStatusLabel(booking.status, {}, loc)}
                  </span>
                </div>
                <div className={`mt-3 flex items-center justify-between gap-2 ${align}`}>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{typeLabel(booking)}</span>
                  <span className="text-xs text-slate-700">
                    {booking.total_amount} {booking.display_currency}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
          {loc("empty", "No bookings found.")}
        </div>
      )}
    </div>
  );
}
