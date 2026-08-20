"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { useLocale } from "@/components/providers/locale-provider";
import { useToast } from "@/components/providers/toast-provider";
import { fetchAgentJson, useAgentApi } from "@/lib/agent-api";
import { formatCurrency } from "@/lib/format";
import { formatKsaDate } from "@/lib/ksa-time";

function payoutStatusLabel(status, loc) {
  const key = String(status || "").toLowerCase();
  const map = {
    pending: loc("status_pending", "Pending"),
    approved: loc("status_approved", "Approved"),
    paid: loc("status_paid", "Paid"),
    rejected: loc("status_rejected", "Rejected"),
    cancelled: loc("status_cancelled", "Cancelled"),
  };
  return map[key] || status || "—";
}

function payoutStatusClass(status) {
  switch (String(status || "").toLowerCase()) {
    case "paid":
      return "bg-emerald-50 text-emerald-700";
    case "approved":
      return "bg-sky-50 text-sky-700";
    case "rejected":
    case "cancelled":
      return "bg-rose-50 text-rose-700";
    case "pending":
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function WalletStat({ label, value, highlight = false, align }) {
  return (
    <div
      className={`rounded-xl border px-3 py-3 shadow-sm ${
        highlight
          ? "border-[#1277BE]/20 bg-[#E8F1F8]"
          : "border-slate-200 bg-white"
      }`}
    >
      <p
        className={`text-[10px] uppercase tracking-[0.14em] ${
          highlight ? "text-[#1277BE]" : "text-slate-500"
        } ${align}`}
      >
        {label}
      </p>
      <p className={`pt-1.5 text-base font-medium text-slate-900 md:text-lg ${align}`}>
        {value}
      </p>
    </div>
  );
}

export default function AgentPayouts() {
  const { direction, language, t } = useLocale();
  const toast = useToast();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.agent.payouts.${key}`, fallback);

  const { data, loading, error, refetch } = useAgentApi("/agent/payouts");
  const payouts = data?.data || [];
  const wallet = data?.wallet || {};
  const currency = wallet.currency || "GBP";
  const available = Number(wallet.commission_available ?? 0);

  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const defaultAmount = useMemo(
    () => (available > 0 ? String(available) : ""),
    [available],
  );

  const openModal = () => {
    setAmount(defaultAmount);
    setNotes("");
    setModalOpen(true);
  };

  const submitPayout = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const parsed = amount === "" ? null : Number(amount);
    if (parsed != null && (!Number.isFinite(parsed) || parsed <= 0)) {
      toast.error(loc("invalid_amount", "Enter a valid payout amount."));
      return;
    }
    if (parsed != null && parsed > available) {
      toast.error(loc("amount_exceeds", "Amount cannot exceed available balance."));
      return;
    }

    setSubmitting(true);
    try {
      const body = { notes: notes.trim() || null };
      if (parsed != null) body.amount = parsed;

      await fetchAgentJson("/agent/payouts", {
        method: "POST",
        body: JSON.stringify(body),
      });
      toast.success(loc("success", "Payout request submitted successfully."));
      setModalOpen(false);
      setNotes("");
      await refetch();
    } catch (err) {
      toast.error(err.message || loc("error_submit", "Unable to submit payout request."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5" dir={direction}>
      <div className={`flex flex-wrap items-center justify-between gap-3 ${align}`}>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#1277BE]">
            {loc("eyebrow", "Payouts")}
          </p>
          <h1 className="mt-1 text-2xl font-normal text-slate-900 md:text-3xl">
            {loc("title", "Wallet & payouts")}
          </h1>
        </div>
        <div className={`flex flex-wrap items-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`}>
          <button
            type="button"
            onClick={openModal}
            disabled={loading || available <= 0}
            className="inline-flex items-center justify-center rounded-full bg-[#1277BE] px-4 py-2 text-xs font-medium text-white hover:bg-[#0f649f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loc("request_payout", "Request payout")}
          </button>
          <Link
            href="/agent/profile"
            className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-white"
          >
            {loc("bank_link", "Update bank details")}
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
      ) : error ? (
        <p className="text-sm text-red-600">{loc("error", "Failed to load payouts.")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            <WalletStat
              align={align}
              label={loc("earned", "Commission earned")}
              value={formatCurrency(wallet.commission_total_earned ?? 0, currency, language)}
            />
            <WalletStat
              align={align}
              highlight
              label={loc("available", "Available balance")}
              value={formatCurrency(available, currency, language)}
            />
            <WalletStat
              align={align}
              label={loc("payouts_pending", "Payouts pending")}
              value={formatCurrency(wallet.payouts_pending_total ?? 0, currency, language)}
            />
            <WalletStat
              align={align}
              label={loc("payouts_paid", "Payouts paid")}
              value={formatCurrency(wallet.payouts_paid_total ?? 0, currency, language)}
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
            <h2 className={`mb-3 text-base font-medium text-slate-900 ${align}`}>
              {loc("history_title", "Payout history")}
            </h2>
            {payouts.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className={`px-3 py-2.5 font-medium ${align}`}>
                        {loc("col_reference", "Payout ID")}
                      </th>
                      <th className={`px-3 py-2.5 font-medium ${align}`}>
                        {loc("col_date", "Date")}
                      </th>
                      <th className={`px-3 py-2.5 font-medium ${align}`}>
                        {loc("col_amount", "Amount")}
                      </th>
                      <th className={`px-3 py-2.5 font-medium ${align}`}>
                        {loc("col_status", "Status")}
                      </th>
                      <th className={`px-3 py-2.5 font-medium ${align}`}>
                        {loc("col_notes", "Notes")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((payout) => {
                      const note = payout.user_notes || payout.notes;
                      return (
                        <tr
                          key={payout.id}
                          className="border-t border-slate-100 hover:bg-slate-50"
                        >
                          <td className={`px-3 py-2.5 font-medium text-slate-900 ${align}`}>
                            {payout.reference_no || `#${payout.id}`}
                          </td>
                          <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                            {payout.created_at
                              ? formatKsaDate(payout.created_at, language)
                              : "—"}
                          </td>
                          <td className={`px-3 py-2.5 text-slate-700 ${align}`}>
                            {formatCurrency(
                              payout.amount ?? 0,
                              payout.currency || currency,
                              language,
                            )}
                          </td>
                          <td className={`px-3 py-2.5 ${align}`}>
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${payoutStatusClass(payout.status)}`}
                            >
                              {payoutStatusLabel(payout.status, loc)}
                            </span>
                          </td>
                          <td className={`px-3 py-2.5 text-slate-500 ${align}`}>
                            {note || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={`text-sm text-slate-500 ${align}`}>
                {loc("empty", "No payout requests yet.")}
              </p>
            )}
          </div>
        </>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={loc("close", "Close")}
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={submitPayout}
            className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            dir={direction}
          >
            <h3 className={`text-xl font-medium text-slate-900 ${align}`}>
              {loc("modal_title", "Request payout")}
            </h3>
            <p className={`mt-2 text-sm text-slate-500 ${align}`}>
              {loc("available_label", "Available")}:{" "}
              {formatCurrency(available, currency, language)}
            </p>

            <label className={`mt-4 block text-sm text-slate-600 ${align}`} htmlFor="payout-amount">
              {loc("amount", "Amount")}
            </label>
            <input
              id="payout-amount"
              type="number"
              min="1"
              step="0.01"
              max={available}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-900"
              placeholder={String(available)}
            />

            <label className={`mt-4 block text-sm text-slate-600 ${align}`} htmlFor="payout-notes">
              {loc("notes", "Notes (optional)")}
            </label>
            <textarea
              id="payout-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              maxLength={1000}
              className="mt-1 w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm text-slate-900"
              placeholder={loc("notes_placeholder", "Add a note for the finance team")}
            />

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting || available <= 0}
                className="inline-flex flex-1 items-center justify-center rounded-full bg-[#1277BE] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0f649f] disabled:opacity-50"
              >
                {submitting
                  ? loc("submitting", "Submitting...")
                  : loc("submit", "Submit request")}
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700"
              >
                {loc("cancel", "Cancel")}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
