"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchApiJson } from "@/lib/api";
import { getStoredAuthToken } from "@/lib/auth";
import {
  readGuestCompare,
  removeGuestCompare,
  resolveGuestCompareItems,
  useCourseEnglishInteractions,
} from "@/lib/interactions";

export function useCompareList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { reloadInteractions } = useCourseEnglishInteractions();

  const loadCompare = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getStoredAuthToken();
      if (token) {
        const json = await fetchApiJson("/courseenglish/compare");
        setItems((json?.items || []).filter((item) => item?.course?.id));
      } else {
        const guestItems = readGuestCompare();
        if (!guestItems.length) {
          setItems([]);
        } else {
          setItems(await resolveGuestCompareItems());
        }
      }
    } catch (e) {
      setError(e?.message || "Failed to load compare list");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompare();

    const onGuestUpdate = () => loadCompare();
    window.addEventListener("guest-interactions-update", onGuestUpdate);
    window.addEventListener("auth-update", onGuestUpdate);
    return () => {
      window.removeEventListener("guest-interactions-update", onGuestUpdate);
      window.removeEventListener("auth-update", onGuestUpdate);
    };
  }, [loadCompare]);

  const removeItem = useCallback(
    async (row) => {
      try {
        const token = getStoredAuthToken();
        if (token) {
          const res = await fetchApiJson("/courseenglish/compare/remove", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              course_type: row.course_type,
              course_id: row.course_id,
            }),
          });
          if (res?.success === false) return;
        } else {
          removeGuestCompare(row.course_type, row.course_id);
        }

        setItems((prev) =>
          prev.filter(
            (item) => !(item.course_type === row.course_type && Number(item.course_id) === Number(row.course_id)),
          ),
        );
        await reloadInteractions();
      } catch {
        // ignore
      }
    },
    [reloadInteractions],
  );

  const clearAll = useCallback(async () => {
    const snapshot = [...items];
    for (const row of snapshot) {
      await removeItem(row);
    }
  }, [items, removeItem]);

  return { items, loading, error, removeItem, clearAll, reload: loadCompare };
}
