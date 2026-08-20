"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { buildAuthUrl, clearAuthSession } from "@/lib/auth";

export function useDashboardLogout() {
    const router = useRouter();

    return useCallback(async () => {
        try {
            const token = localStorage.getItem("auth_token");
            const tokenType = localStorage.getItem("auth_token_type") || "Bearer";
            if (token) {
                await fetch(buildAuthUrl("/auth/logout"), {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `${tokenType} ${token}`,
                    },
                });
            }
        } catch {
            // ignore
        } finally {
            clearAuthSession();
            router.push("/");
        }
    }, [router]);
}
