"use client";

import { useMemo } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useAgentApi, useAgentUser } from "@/lib/agent-api";

export function useAgentDashboard() {
    const { direction, t } = useLocale();
    const isRtl = direction === "rtl";
    const loc = (key, fallback = "") => t(`pages.agent.dashboard.${key}`, fallback);
    const { user } = useAgentUser();
    const { data: overviewData, loading: overviewLoading, error: overviewError } = useAgentApi("/agent/overview");
    const { data: agentData } = useAgentApi("/agent/me");
    const { data: studentsData, loading: studentsLoading } = useAgentApi("/agent/students?per_page=5");

    const agent = agentData?.data || {};
    const overview = overviewData?.data || {};
    const students = studentsData?.data || [];
    const firstName = (user?.name || agent?.name || "").trim().split(/\s+/)[0] || "—";

    const stats = useMemo(
        () => [
            {
                title: loc("students_total", "Total students"),
                value: overviewLoading ? "…" : (overview.students_total ?? students.length ?? "—"),
                hint: loc("all_time", "All time"),
            },
            {
                title: loc("referrals_active", "Active referrals"),
                value: overviewLoading ? "…" : (overview.referrals_active ?? (agent.referral_code ? 1 : 0)),
                hint: loc("active", "Active"),
            },
            {
                title: loc("commission", "Commission"),
                value: overviewLoading
                    ? "…"
                    : overview.commission_percent
                        ? `${overview.commission_percent}%`
                        : agent.commission_percent
                            ? `${agent.commission_percent}%`
                            : "—",
                hint: loc("rate", "Rate"),
            },
            {
                title: loc("status", "Status"),
                value: overviewLoading
                    ? "…"
                    : (overview.status || agent.status || "—").toString().toUpperCase(),
                hint: loc("account", "Account"),
            },
        ],
        [agent, overview, overviewLoading, students.length, loc],
    );

    return {
        direction,
        isRtl,
        loc,
        user,
        agent,
        students,
        firstName,
        stats,
        overviewError,
        studentsLoading,
    };
}
