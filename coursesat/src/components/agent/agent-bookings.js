"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useAgentApi } from "@/lib/agent-api";
import {
  BOOKING_STATUS_FILTER_OPTIONS,
  bookingStatusClass,
  bookingStatusLabel,
} from "@/lib/counselor-booking-status";

export default function AgentBookings() {
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const loc = (key, fallback = "") => t(`pages.agent.bookings.${key}`, fallback);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("all");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (type && type !== "all") params.set("type", type === "language_course" ? "language" : "online");
    return `/agent/bookings?${params.toString()}`;
  }, [page, search, status, type]);

  const { data, loading, error } = useAgentApi(query);
  const bookings = data?.data || [];
  const totalPages = data?.meta?.last_page || 1;
  const align = isRtl ? "text-right" : "text-left";

  return (
    <div className="space-y-6" dir={direction}>
      <div className={align}>
        <p className="text-xs font-normal uppercase tracking-[0.2em] text-slate-600">{loc("eyebrow", "Bookings")}</p>
        <h1 className="text-2xl font-normal text-slate-900 md:text-3xl">{loc("list_title", "Student bookings")}</h1>
        <p className="mt-2 text-lg text-slate-500">
          {loc("list_subtitle", "View bookings you made for your students.")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/language-institutes"
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <h2 className={`text-lg font-normal text-[#102233] ${align}`}>{loc("institutes_title", "Language institutes")}</h2>
          <p className={`mt-2 text-sm text-slate-500 ${align}`}>
            {loc("institutes_desc", "Book in-person language courses at accredited institutes worldwide.")}
          </p>
        </Link>
        <Link
          href="/online-courses"
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <h2 className={`text-lg font-normal text-[#102233] ${align}`}>{loc("online_title", "Online courses")}</h2>
          <p className={`mt-2 text-sm text-slate-500 ${align}`}>
            {loc("online_desc", "Book flexible online English courses for your students.")}
          </p>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={loc("search", "Search by reference or email")}
          className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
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
          onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm"
        >
          <option value="all">{loc("all_types", "All types")}</option>
          <option value="language_course">{loc("type_language", "Language course")}</option>
          <option value="online_course">{loc("type_online", "Online course")}</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{loc("error", "Failed to load bookings.")}</div>
      ) : null}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : bookings.length ? (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div
                key={`${booking.type}-${booking.id}`}
                className="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div className={align}>
                  <p className="text-sm font-normal text-slate-900">{booking.reference_no}</p>
                  <p className="text-xs text-slate-500">
                    {booking.contact_name} • {booking.school_name || loc("online_course", "Online course")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${bookingStatusClass(booking.status)}`}>
                    {booking.status_label || bookingStatusLabel(booking.status, {}, loc)}
                  </span>
                  <span className="text-sm text-slate-700">
                    {booking.total_amount} {booking.display_currency}
                  </span>
                  <Link
                    href={`/agent/bookings/${booking.type}/${booking.id}`}
                    className="rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-white"
                  >
                    {loc("view", "View")}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={`text-sm text-slate-500 ${align}`}>{loc("empty", "No bookings found.")}</div>
        )}
      </div>

      {totalPages > 1 ? (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            {loc("prev", "Prev")}
          </button>
          <span className="text-sm text-slate-600">{loc("page", "Page")} {page} / {totalPages}</span>
          <button
            type="button"
            className="rounded-full border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            {loc("next", "Next")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
