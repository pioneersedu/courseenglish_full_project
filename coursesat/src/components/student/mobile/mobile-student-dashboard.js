"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar } from "@fortawesome/free-solid-svg-icons";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { formatCurrency } from "@/lib/format";
import { normalizeImageUrl, pickBookingImage } from "@/lib/student-media";

export default function MobileStudentDashboard() {
  const {
    direction,
    language,
    isRtl,
    isArabic,
    loc,
    bookingsLoading,
    recentBooking,
    firstName,
    displayTitle,
    stats,
  } = useStudentDashboard();

  const align = isRtl ? "text-right" : "text-left";

  return (
    <div className="space-y-5">
      <section className={`rounded-2xl border border-slate-200 bg-white px-5 py-4 ${align}`}>
        <h1 className="text-2xl font-semibold leading-tight text-[#102233]">
          {loc("title", "Hello, {name} 👋").replace("{name}", firstName)}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{loc("subtitle", "Quick view of your activity.")}</p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        {stats.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="flex flex-col items-center justify-center rounded-[20px] border border-slate-300 bg-white p-4 text-center transition active:scale-[0.98]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#E8F1F8] text-[#1277BE]">
              <FontAwesomeIcon icon={item.icon} className="text-[14px]" />
            </span>
            <p className="mt-2 text-[12px] leading-tight text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold leading-none text-[#102233]">{item.value}</p>
          </Link>
        ))}
      </section>

      <section className={align}>
        <h2 className="text-xl font-semibold text-[#102233]">{loc("recent_title", "Recent Activity")}</h2>
        <p className="mt-1 text-sm text-slate-500">{loc("recent_sub", "Quick view of recent schools and courses.")}</p>

        {bookingsLoading ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-400">...</div>
        ) : recentBooking ? (
          <div className="mt-4">
            <Link
              href="/student/bookings"
              className="block w-full rounded-[18px] border border-[#C8D8E8] bg-white p-2 shadow-sm"
              dir={direction}
            >
              <div className="relative overflow-hidden rounded-[14px] border border-slate-200 bg-slate-100">
                <img
                  src={pickBookingImage(recentBooking)}
                  alt={recentBooking?.course_name || "Booking"}
                  className="h-[180px] w-full object-cover"
                  loading="lazy" decoding="async"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/assets/hero.png";
                  }}
                />
                <div className="absolute right-2 top-2 flex flex-col items-end gap-1.5">
                  <span className="rounded-lg bg-[#A3AFBA] px-2.5 py-1 text-[12px] font-medium text-white">
                    {loc("top_rated", "Top Rated")}
                  </span>
                  <span className="rounded-lg bg-[#EA3944] px-2.5 py-1 text-[12px] font-medium text-white">
                    {loc("discount", "20% OFF")}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2 text-[13px] text-slate-500">
                  {recentBooking?.country_flag ? (
                    <img
                      src={normalizeImageUrl(recentBooking.country_flag) || "/assets/flags/uk.svg"}
                      alt=""
                      className="h-4 w-6 object-cover"
                      loading="lazy" decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/assets/flags/uk.svg";
                      }}
                    />
                  ) : null}
                  <span>
                    {isArabic
                      ? recentBooking?.country_ar_name || recentBooking?.country_name || "-"
                      : recentBooking?.country_name || "-"}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[#F6C33E]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FontAwesomeIcon
                      key={star}
                      icon={faStar}
                      className={`text-[13px] ${star <= Number(recentBooking?.rating || 4) ? "opacity-100" : "opacity-20"}`}
                    />
                  ))}
                </div>
              </div>

              <h3 className="mt-2 px-1 text-[18px] font-semibold leading-tight text-[#102233]">{displayTitle}</h3>
              <p className="mt-1 px-1 text-[13px] text-slate-500">
                {isArabic
                  ? recentBooking?.course_ar_name || recentBooking?.course_name || "-"
                  : recentBooking?.course_name || recentBooking?.course_ar_name || "-"}
              </p>

              <div className="my-4 px-1">
                <span className="rounded-2xl bg-[#E8F1F8] px-3 py-1.5 text-[12px] font-normal text-slate-600">
                  {isArabic
                    ? recentBooking?.course_type_ar || recentBooking?.course_ar_name || recentBooking?.course_type || recentBooking?.course_name || "-"
                    : recentBooking?.course_type || recentBooking?.course_name || recentBooking?.course_type_ar || recentBooking?.course_ar_name || "-"}
                </span>
              </div>

              <div className="mb-1 flex items-center gap-2 px-1">
                <p className="text-xs font-semibold leading-none text-[#102233]">
                  {formatCurrency(recentBooking?.final_price || recentBooking?.total || 0, recentBooking?.currency || "SAR", language)}
                  <span className="text-xs font-normal text-slate-500"> {loc("per_week", "/ week")}</span>
                </p>
                <p className="text-xs text-slate-400 line-through">
                  {formatCurrency(
                    recentBooking?.original_price ||
                      Number(recentBooking?.final_price || recentBooking?.total || 0) * 1.2,
                    recentBooking?.currency || "SAR",
                    language,
                  )}
                </p>
              </div>
            </Link>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h3 className="text-xl font-semibold text-[#102233]">{loc("no_activity", "No activity yet")}</h3>
            <p className="mt-2 text-sm text-slate-500">{loc("no_activity_desc", "Start by saving schools or placing your first booking.")}</p>
          </div>
        )}
      </section>
    </div>
  );
}
