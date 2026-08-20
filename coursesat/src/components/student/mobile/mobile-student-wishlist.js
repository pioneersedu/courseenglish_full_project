"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";

import MobileWishlistCard from "@/components/student/mobile/mobile-wishlist-card";
import { useLocale } from "@/components/providers/locale-provider";
import { getImageUrl } from "@/lib/api";
import { mapWishlistItem } from "@/lib/student-wishlist";
import { useWishlistList } from "@/hooks/use-wishlist-list";

export default function MobileStudentWishlist() {
  const { direction, t } = useLocale();
  const loc = (key, fallback = "") => t(`pages.student.wishlist.${key}`, fallback);
  const { items, loading, error, removeItem } = useWishlistList();

  const list = useMemo(
    () => items.map((item) => mapWishlistItem(item, getImageUrl)).filter(Boolean),
    [items],
  );

  const removeFromWishlist = useCallback(
    async (courseId, courseType) => {
      await removeItem({
        course_type: courseType || "language_courses",
        course_id: Number(courseId),
      });
      return true;
    },
    [removeItem],
  );

  if (loading) {
    return <div className="py-12 text-center text-slate-500">...</div>;
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 px-6 py-8 text-center text-sm text-red-700">
        {loc("error", "Failed to load wishlist")}
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="rounded-2xl bg-white px-6 py-10 text-center shadow-[0_2px_12px_rgba(16,34,51,0.06)]">
        <h3 className="text-xl font-semibold text-[#102233]">{loc("empty", "No wishlist items")}</h3>
        <p className="mt-2 text-sm text-slate-500">{loc("empty_sub", "Start adding schools from listing pages.")}</p>
        <Link
          href="/language-institutes"
          className="mt-5 inline-block rounded-2xl bg-[#0070CD] px-8 py-3.5 text-[15px] font-semibold text-white"
        >
          {loc("explore", "Explore institutes")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4" dir={direction}>
      {list.map(({ item, institute }) => (
        <MobileWishlistCard
          key={`${item.course_type}:${item.course_id}`}
          institute={institute}
          onRemove={() => removeFromWishlist(institute.id, item.course_type || "language_courses")}
        />
      ))}
    </div>
  );
}
