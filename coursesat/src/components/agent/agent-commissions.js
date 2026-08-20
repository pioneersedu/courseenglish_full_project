"use client";

import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useAgentApi } from "@/lib/agent-api";
import { formatCurrency } from "@/lib/format";

function commissionStatusClass(status) {
  switch (String(status || "").toLowerCase()) {
    case "paid":
      return "bg-emerald-50 text-emerald-700";
    case "confirmed":
      return "bg-sky-50 text-sky-700";
    case "pending":
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function commissionStatusLabel(status, loc) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "pending") {
    return loc("status_pending_unconfirmed", "Student not confirmed yet");
  }
  return loc(`status_${normalized}`, status);
}

export default function AgentCommissions() {
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.agent.commissions.${key}`, fallback);

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), per_page: "15" });
    if (status) params.set("status", status);
    return `/agent/commissions?${params.toString()}`;
  }, [page, status]);

  const { data, loading, error } = useAgentApi(query);
  const rows = data?.data || [];
  const meta = data?.meta || {};
  const wallet = data?.wallet || {};
  const currency = wallet.currency || "GBP";

  return (
    <div className="space-y-6" dir={direction}>
      <div className={align}>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#1277BE]">
          {loc("eyebrow", "Commissions")}
        </p>
        <h1 className="mt-2 text-3xl font-normal text-slate-900">
          {loc("title", "Commission history")}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {loc(
            "subtitle",
            "All commissions from your students and referral bookings.",
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
            {loc("earned", "Total earned")}
          </p>
          <p className="pt-3 text-2xl text-slate-900">
            {formatCurrency(wallet.commission_total_earned ?? 0, currency, language)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
            {loc("available", "Available")}
          </p>
          <p className="pt-3 text-2xl text-slate-900">
            {formatCurrency(wallet.commission_available ?? 0, currency, language)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
            {loc("rate", "Your rate")}
          </p>
          <p className="pt-3 text-2xl text-slate-900">
            {wallet.commission_percent != null ? `${wallet.commission_percent}%` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
            {loc("payouts_paid", "Paid out")}
          </p>
          <p className="pt-3 text-2xl text-slate-900">
            {formatCurrency(wallet.payouts_paid_total ?? 0, currency, language)}
          </p>
        </div>
      </div>

      <div className={`flex flex-wrap items-center gap-3 ${align}`}>
        <label className="text-sm text-slate-600" htmlFor="commission-status">
          {loc("filter_status", "Status")}
        </label>
        <select
          id="commission-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800"
        >
          <option value="">{loc("all_statuses", "All statuses")}</option>
          <option value="pending">{loc("status_pending", "Pending")}</option>
          <option value="confirmed">{loc("status_confirmed", "Confirmed")}</option>
          <option value="paid">{loc("status_paid", "Paid")}</option>
        </select>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
        ) : error ? (
          <p className="text-sm text-red-600">{loc("error", "Failed to load commissions.")}</p>
        ) : rows.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("student", "Student")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("booking_ref", "Booking")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("tuition_total", "Total tuition fees")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("commission", "Commission")}</th>
                  <th className={`px-3 py-3 font-medium ${align}`}>{loc("status", "Status")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-50">
                    <td className={`px-3 py-3 text-slate-900 ${align}`}>
                      {row.student_name || "—"}
                    </td>
                    <td className={`px-3 py-3 text-slate-700 ${align}`}>
                      {row.booking_reference || row.booking_id || "—"}
                    </td>
                    <td className={`px-3 py-3 text-slate-700 ${align}`}>
                      {formatCurrency(row.tuition_total ?? row.booking_total ?? 0, row.currency || currency, language)}
                    </td>
                    <td className={`px-3 py-3 font-medium text-slate-900 ${align}`}>
                      {formatCurrency(row.commission_amount ?? 0, row.currency || currency, language)}
                      {row.commission_percent != null ? (
                        <span className="ms-1 text-xs font-normal text-slate-500">
                          ({row.commission_percent}%)
                        </span>
                      ) : null}
                    </td>
                    <td className={`px-3 py-3 ${align}`}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${commissionStatusClass(row.status)}`}
                      >
                        {commissionStatusLabel(row.status, loc)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`text-sm text-slate-500 ${align}`}>
            {loc("empty", "No commissions yet.")}
          </p>
        )}

        {meta.last_page > 1 ? (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-full border border-slate-300 px-4 py-2 disabled:opacity-40"
            >
              {loc("prev", "Prev")}
            </button>
            <span>
              {loc("page", "Page")} {meta.current_page || page} / {meta.last_page}
            </span>
            <button
              type="button"
              disabled={page >= (meta.last_page || 1)}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-full border border-slate-300 px-4 py-2 disabled:opacity-40"
            >
              {loc("next", "Next")}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
