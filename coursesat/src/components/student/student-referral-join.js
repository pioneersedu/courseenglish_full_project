"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { fetchApiJson } from "@/lib/api";
import { useStudentReferralProgram } from "@/hooks/use-student-referral-program";

export default function StudentReferralJoin() {
  const router = useRouter();
  const { direction, t } = useLocale();
  const isRtl = direction === "rtl";
  const align = isRtl ? "text-right" : "text-left";
  const loc = (key, fallback = "") => t(`pages.student.referrals.${key}`, fallback);

  const { referrals, joined, programActive, loading, refresh } = useStudentReferralProgram();
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    if (!loading && joined) {
      router.replace("/student/referrals");
    }
  }, [joined, loading, router]);

  const joinProgram = async () => {
    if (joining || !programActive) return;

    setJoining(true);
    setJoinError("");

    try {
      await fetchApiJson("/courseenglish/student/referrals/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      await refresh();
      router.replace("/student/referrals");
    } catch (err) {
      const message = String(err?.message || "");
      const unavailable = /not supported|could not be found|not available|\(503\)/i.test(message);

      setJoinError(
        unavailable
          ? loc(
              "join_unavailable",
              "Referral join is not available on the server yet. Please try again later or contact support.",
            )
          : message || loc("join_error", "Unable to join the referral program."),
      );
    } finally {
      setJoining(false);
    }
  };

  const discountPercent = referrals.discount_percent ?? 0;
  const commissionPercent = referrals.commission_percent ?? 0;

  const infoLines = [
    { key: "step_share", text: loc("step_share", "Share your referral link or code with friends.") },
    {
      key: "step_discount",
      text: loc("step_discount", "They get {percent}% off course fees when they book.").replace("{percent}", String(discountPercent)),
    },
    {
      key: "step_earn",
      text: loc("step_earn", "You earn {percent}% commission when they complete a booking.").replace("{percent}", String(commissionPercent)),
    },
  ];

  if (loading || joined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500" dir={direction}>
        ...
      </div>
    );
  }

  return (
    <div dir={direction}>
      <div className={`mx-auto max-w-md ${align}`}>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-semibold text-[#102233]">
            {loc("join_eyebrow", "Referral program")}
          </h1>

          <div className="mt-4 space-y-2 text-sm leading-relaxed text-slate-600">
            {infoLines.map((line) => (
              <p key={line.key}>{line.text}</p>
            ))}
          </div>

          {!programActive ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {loc("program_inactive", "The referral program is temporarily unavailable.")}
            </div>
          ) : null}

          {joinError ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{joinError}</div>
          ) : null}

          <button
            type="button"
            onClick={joinProgram}
            disabled={!programActive || joining}
            className="mt-5 w-full rounded-xl bg-[#1277BE] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f649f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {joining ? loc("join_submitting", "Joining...") : loc("join_cta", "Join referral program")}
          </button>
        </div>
      </div>
    </div>
  );
}
