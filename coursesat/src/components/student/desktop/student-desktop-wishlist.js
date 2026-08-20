"use client";

import Link from "next/link";
import { useCallback, useMemo } from "react";

import InstituteCard from "@/components/shared/institute-card";
import { useLocale } from "@/components/providers/locale-provider";
import { getImageUrl } from "@/lib/api";
import { mapWishlistItem } from "@/lib/student-wishlist";
import { useWishlistList } from "@/hooks/use-wishlist-list";

export default function StudentDesktopWishlist() {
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
    return <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500">{loc("loading", "Loading...")}</div>;
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
        {loc("error", "Failed to load wishlist")}
      </div>
    );
  }

  return (
    <div className="space-y-6" dir={direction}>
      <section>
        <h1 className="text-3xl font-semibold text-[#102233]">
          {loc("title", "Wishlist")} ({list.length})
        </h1>
        <p className="mt-2 text-xl text-slate-500">{loc("subtitle", "Save institutes to revisit and compare later.")}</p>
      </section>

      {list.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <h3 className="text-[30px] font-semibold text-[#102233]">{loc("empty", "No wishlist items")}</h3>
          <p className="mt-2 text-[18px] text-slate-500">{loc("empty_sub", "Start adding schools from listing pages.")}</p>
          <Link
            href="/language-institutes"
            className="mt-5 inline-block rounded-2xl bg-[#1277BE] px-8 py-4 text-[18px] font-medium text-white"
          >
            {loc("explore", "Explore")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map(({ item, institute }) => (
            <InstituteCard
              key={`${item.course_type}:${item.course_id}`}
              institute={institute}
              variant="wishlist"
              type={item.course_type || "language_courses"}
              onRemove={(id, courseType) => removeFromWishlist(id, courseType || item.course_type || "language_courses")}
            />
          ))}
        </div>
      )}
    </div>
  );
}
