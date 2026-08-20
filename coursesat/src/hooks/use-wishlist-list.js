"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchApiJson } from "@/lib/api";
import { getStoredAuthToken } from "@/lib/auth";
import {
  readGuestWishlist,
  removeGuestWishlist,
  resolveGuestWishlistItems,
  useCourseEnglishInteractions,
} from "@/lib/interactions";

export function useWishlistList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { reloadInteractions } = useCourseEnglishInteractions();

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getStoredAuthToken();
      if (token) {
        const json = await fetchApiJson("/courseenglish/wishlist");
        setItems((json?.items || []).filter((item) => item?.course?.id));
      } else {
        const guestItems = readGuestWishlist();
        if (!guestItems.length) {
          setItems([]);
        } else {
          setItems(await resolveGuestWishlistItems());
        }
      }
    } catch (e) {
      setError(e?.message || "Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();

    const onGuestUpdate = () => loadWishlist();
    window.addEventListener("guest-interactions-update", onGuestUpdate);
    window.addEventListener("auth-update", onGuestUpdate);
    return () => {
      window.removeEventListener("guest-interactions-update", onGuestUpdate);
      window.removeEventListener("auth-update", onGuestUpdate);
    };
  }, [loadWishlist]);

  const removeItem = useCallback(
    async (row) => {
      try {
        const token = getStoredAuthToken();
        if (token) {
          const res = await fetchApiJson("/courseenglish/wishlist/remove", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              course_type: row.course_type,
              course_id: row.course_id,
            }),
          });
          if (res?.success === false) return;
        } else {
          removeGuestWishlist(row.course_type, row.course_id);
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

  return { items, loading, error, removeItem, reload: loadWishlist };
}
