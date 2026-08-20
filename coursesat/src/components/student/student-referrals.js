"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faShareNodes } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { useApi } from "@/lib/api";
import { useStudentReferralProgram } from "@/hooks/use-student-referral-program";
import { buildAuthUrl, getStoredAuthToken, getStoredAuthTokenType } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { formatKsaDate } from "@/lib/ksa-time";

function Metric({ title, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-5 shadow-sm">
      <p className="text-xs font-normal uppercase tracking-[0.18em] text-slate-500">{title}</p>
      <p className="pt-3 text-3xl font-normal text-slate-900">{value ?? "—"}</p>
    </div>
  );
}

function statusLabel(status, loc) {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "qualified") return loc("status_qualified", "Booked");
  if (normalized === "pending") return loc("status_pending", "Signed up");
  return loc("status_unknown", "In progress");
}

function payoutStatusLabel(status, loc) {
  const normalized = String(status || "").toLowerCase();
  const map = {
    pending: loc("payout_pending", "Pending"),
    approved: loc("payout_approved", "Approved"),
    paid: loc("payout_paid", "Paid"),
    rejected: loc("payout_rejected", "Rejected"),
    cancelled: loc("payout_cancelled", "Cancelled"),
  };
  return map[normalized] || status;
}

export default function StudentReferrals() {
  const router = useRouter();
  const { direction, language, t } = useLocale();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.student.referrals.${key}`, fallback);

  const { joined, loading: joinStatusLoading } = useStudentReferralProgram();
  const { data, loading, error, refetch } = useApi(joined ? "/courseenglish/student/referrals" : null);
  const { data: attributionsData, loading: attributionsLoading } = useApi(
    joined ? "/courseenglish/student/referrals/attributions?per_page=10" : null,
  );
  const { data: commissionsData, loading: commissionsLoading } = useApi(
    joined ? "/courseenglish/student/referrals/commissions?per_page=10" : null,
  );
  const { data: payoutsData, refetch: refetchPayouts } = useApi(joined ? "/courseenglish/student/payouts" : null);

  const [copied, setCopied] = useState("");
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutMessage, setPayoutMessage] = useState("");
  const [payoutSuccess, setPayoutSuccess] = useState(false);

  const referrals = data?.data || {};
  const referralCode = referrals.referral_code || "";
  const referralLink = referrals.referral_link || "";
  const attributions = attributionsData?.data || [];
  const commissions = commissionsData?.data || [];
  const payouts = payoutsData?.data || [];

  const copyText = useCallback(async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      // ignore
    }
  }, []);

  const shareLink = () => {
    if (!referralLink) return;
    if (navigator.share) {
      navigator.share({
        title: "Course English",
        text: loc("share_text", "Join via my referral link"),
        url: referralLink,
      });
    } else {
      window.open(referralLink, "_blank");
    }
  };

  const requestPayout = async () => {
    if (payoutLoading) return;
    setPayoutLoading(true);
    setPayoutMessage("");
    setPayoutSuccess(false);

    try {
      const token = getStoredAuthToken();
      const tokenType = getStoredAuthTokenType();
      const response = await fetch(buildAuthUrl("/student/payouts"), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `${tokenType} ${token}`,
        },
        body: JSON.stringify({}),
      });
      const json = await response.json();
      if (!response.ok || !json?.success) {
        throw new Error(json?.message || loc("payout_error", "Unable to submit payout request."));
      }
      setPayoutMessage(loc("payout_success", "Payout request submitted successfully."));
      setPayoutSuccess(true);
      await refetchPayouts();
      await refetch();
    } catch (err) {
      setPayoutMessage(err.message || loc("payout_error", "Unable to submit payout request."));
      setPayoutSuccess(false);
    } finally {
      setPayoutLoading(false);
    }
  };

  const discountPercent = referrals.discount_percent ?? 0;
  const commissionPercent = referrals.commission_percent ?? 0;
  const balance = referrals.reward_balance_sar ?? 0;
  const totalEarned = referrals.reward_total_sar ?? 0;
  const programActive = referrals.program_active !== false;

  useEffect(() => {
    if (!joinStatusLoading && !joined) {
      router.replace("/student/referrals/join");
    }
  }, [joined, joinStatusLoading, router]);

  if (joinStatusLoading || !joined) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500" dir={direction}>
        ...
      </div>
    );
  }

  return (
    <div className="space-y-6" dir={direction}>
      <div className={`flex flex-col gap-3 md:flex-row md:items-center md:justify-between ${align}`}>
        <div>
          <p className="text-xs font-normal uppercase tracking-[0.2em] text-slate-600">{loc("eyebrow", "Referrals")}</p>
          <h1 className="text-2xl font-normal text-slate-900 md:text-3xl">{loc("title", "Refer friends, earn rewards")}</h1>
          <p className="mt-2 text-lg text-slate-500">{loc("subtitle", "Share your link and track signups from your dashboard.")}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
          <button
            type="button"
            onClick={() => copyText(referralCode, "code")}
            disabled={!referralCode}
            className="rounded-full border border-slate-300 px-3 py-1.5 font-normal hover:bg-white disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faCopy} className={isRtl ? "ml-1.5" : "mr-1.5"} />
            {copied === "code" ? loc("copied", "Copied!") : loc("copy_code", "Copy code")}
          </button>
          <button
            type="button"
            onClick={() => copyText(referralLink, "link")}
            disabled={!referralLink}
            className="rounded-full border border-slate-300 px-3 py-1.5 font-normal hover:bg-white disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faCopy} className={isRtl ? "ml-1.5" : "mr-1.5"} />
            {copied === "link" ? loc("copied", "Copied!") : loc("copy_link", "Copy link")}
          </button>
          <button
            type="button"
            onClick={shareLink}
            disabled={!referralLink}
            className="rounded-full bg-[#1277BE] px-3 py-1.5 font-normal text-white hover:bg-[#0f649f] disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faShareNodes} className={isRtl ? "ml-1.5" : "mr-1.5"} />
            {loc("share", "Share")}
          </button>
        </div>
      </div>

      {!programActive ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {loc("program_inactive", "The referral program is temporarily unavailable. Your link will work again once it is re-enabled.")}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{loc("error", "Failed to load referrals.")}</div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">...</div>
      ) : (
        <>
          <div className="rounded-3xl border border-slate-200 bg-[#E8F1F8] p-6 shadow-sm">
            <h2 className={`text-lg font-medium text-[#102233] ${align}`}>{loc("how_it_works", "How it works")}</h2>
            <ol className={`mt-4 space-y-2 text-sm text-slate-700 ${align}`}>
              <li>
                {loc("step_share", "Share your referral link or code with friends.")}
              </li>
              <li>
                {loc("step_discount", "They get {percent}% off course fees when they book.")
                  .replace("{percent}", String(discountPercent))}
              </li>
              <li>
                {loc("step_earn", "You earn {percent}% commission when they complete a booking.")
                  .replace("{percent}", String(commissionPercent))}
              </li>
            </ol>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric title={loc("total_clicks", "Total clicks")} value={referrals.total_clicks} />
            <Metric title={loc("signups", "Signups")} value={referrals.signups} />
            <Metric title={loc("bookings", "Bookings")} value={referrals.bookings ?? referrals.qualified} />
            <Metric
              title={loc("reward_balance", "Reward balance")}
              value={formatCurrency(balance, "SAR", language)}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className={`text-xs uppercase tracking-[0.18em] text-slate-500 ${align}`}>{loc("your_code", "Your referral code")}</p>
              <p className={`mt-2 text-2xl font-medium text-[#102233] ${align}`}>{referralCode || "—"}</p>
              <p className={`mt-3 break-all text-xs text-slate-500 ${align}`}>
                {loc("your_link", "Your referral link:")}{" "}
                <span className="text-slate-700">{referralLink || "—"}</span>
              </p>
              <p className={`mt-3 text-sm text-slate-500 ${align}`}>
                {loc("hint", "Friends who sign up through your link count toward your referral stats.")}
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className={`text-lg font-medium text-[#102233] ${align}`}>{loc("earnings_title", "Your earnings")}</h2>
              <dl className={`mt-4 space-y-3 text-sm ${align}`}>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">{loc("reward_balance", "Reward balance")}</dt>
                  <dd className="font-medium text-slate-900">{formatCurrency(balance, "SAR", language)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">{loc("lifetime_earned", "Lifetime earned")}</dt>
                  <dd className="font-medium text-slate-900">{formatCurrency(totalEarned, "SAR", language)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">{loc("commission_rate", "Commission rate")}</dt>
                  <dd className="font-medium text-slate-900">{commissionPercent}%</dd>
                </div>
              </dl>
              <div className={`mt-5 flex flex-wrap gap-3 ${isRtl ? "justify-end" : ""}`}>
                <button
                  type="button"
                  onClick={requestPayout}
                  disabled={payoutLoading || balance <= 0}
                  className="rounded-full bg-[#1277BE] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0f649f] disabled:opacity-50"
                >
                  {payoutLoading ? loc("payout_submitting", "Submitting...") : loc("request_payout", "Request payout")}
                </button>
                <Link
                  href="/student/profile"
                  className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {loc("bank_details", "Bank details")}
                </Link>
              </div>
              {payoutMessage ? (
                <p className={`mt-3 text-sm ${payoutSuccess ? "text-emerald-600" : "text-red-600"} ${align}`}>
                  {payoutMessage}
                </p>
              ) : null}
              <p className={`mt-2 text-xs text-slate-500 ${align}`}>
                {loc("payout_hint", "Add your bank details in Profile before requesting a payout.")}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className={`text-lg font-medium text-[#102233] ${align}`}>{loc("friends_title", "Friends you referred")}</h2>
            {attributionsLoading ? (
              <p className={`mt-4 text-sm text-slate-500 ${align}`}>...</p>
            ) : attributions.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className={`border-b border-slate-200 text-slate-500 ${align}`}>
                      <th className="px-3 py-2 font-normal">{loc("col_name", "Name")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_email", "Email")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_status", "Status")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_joined", "Joined")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_earned", "Earned")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attributions.map((row) => (
                      <tr key={row.id} className="border-b border-slate-100">
                        <td className="px-3 py-3 text-slate-800">{row.name || "—"}</td>
                        <td className="px-3 py-3 text-slate-600">{row.email_masked || "—"}</td>
                        <td className="px-3 py-3 text-slate-600">{statusLabel(row.status, loc)}</td>
                        <td className="px-3 py-3 text-slate-600">
                          {row.joined_at ? formatKsaDate(row.joined_at, language) : "—"}
                        </td>
                        <td className="px-3 py-3 text-slate-800">
                          {formatCurrency(row.commission_earned, "SAR", language)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={`mt-4 text-sm text-slate-500 ${align}`}>
                {loc("friends_empty", "No referred friends yet. Share your link to get started.")}
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className={`text-lg font-medium text-[#102233] ${align}`}>{loc("commissions_title", "Commission history")}</h2>
            {commissionsLoading ? (
              <p className={`mt-4 text-sm text-slate-500 ${align}`}>...</p>
            ) : commissions.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className={`border-b border-slate-200 text-slate-500 ${align}`}>
                      <th className="px-3 py-2 font-normal">{loc("col_friend", "Friend")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_booking", "Booking")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_amount", "Commission")}</th>
                      <th className="px-3 py-2 font-normal">{loc("col_status", "Status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commissions.map((row) => (
                      <tr key={row.id} className="border-b border-slate-100">
                        <td className="px-3 py-3 text-slate-800">{row.referred_name || "—"}</td>
                        <td className="px-3 py-3 text-slate-600">{row.booking_reference || "—"}</td>
                        <td className="px-3 py-3 text-slate-800">
                          {formatCurrency(row.commission_amount, row.currency || "SAR", language)}
                        </td>
                        <td className="px-3 py-3 text-slate-600">{row.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={`mt-4 text-sm text-slate-500 ${align}`}>
                {loc("commissions_empty", "No commissions yet. You earn when referred friends complete a booking.")}
              </p>
            )}
          </div>

          {payouts.length ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className={`text-lg font-medium text-[#102233] ${align}`}>{loc("payouts_title", "Payout requests")}</h2>
              <div className="mt-4 space-y-3">
                {payouts.map((payout) => (
                  <div
                    key={payout.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm ${align}`}
                  >
                    <div>
                      <p className="font-medium text-slate-800">{payout.reference_no}</p>
                      <p className="text-xs text-slate-500">
                        {payout.created_at ? formatKsaDate(payout.created_at, language) : ""}
                      </p>
                    </div>
                    <div className="text-slate-800">{formatCurrency(payout.amount, payout.currency || "SAR", language)}</div>
                    <div className="text-slate-600">{payoutStatusLabel(payout.status, loc)}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
