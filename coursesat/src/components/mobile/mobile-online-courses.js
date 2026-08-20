"use client";

import { useMemo } from "react";

import MobileHeader from "@/components/mobile/mobile-header";
import MobileFooter from "@/components/mobile/mobile-footer";
import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import OnlineCourseCard, { mapOnlineCourse, onlineCourseHref } from "@/components/shared/online-course-card";
import { useApi } from "@/lib/api";
import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";

export default function MobileOnlineCourses() {
  const { data, loading } = useApi("/courseenglish/online-courses");
  const { language, direction, t } = useLocale();
  const { currency } = useCurrency();
  const isArabic = language === "ar";

  const courses = useMemo(
    () => (data?.online_courses ?? []).map((course) => mapOnlineCourse(course, isArabic)),
    [data?.online_courses, isArabic],
  );

  const heading = t("pages.online_courses.hero.heading");
  const subheading = t("pages.online_courses.hero.subheading");
  const emptyText = t("pages.online_courses.results.empty");

  return (
    <div className="flex min-h-screen flex-col bg-[#EEF4FB] pb-[88px]" dir={direction}>
      <MobileHeader />

      <main className="flex-1 px-4 py-8">
        <section className="mb-8 text-center">
          <h1 className="text-[24px] font-bold leading-[1.35] text-[#102233]">{heading}</h1>
          <p className="mx-auto mt-3 max-w-[340px] text-[14px] leading-[22px] text-[#6B7280]">{subheading}</p>
        </section>

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1F63AE] border-t-transparent" />
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-3xl border border-[#E4EDF8] bg-white p-10 text-center text-[14px] text-[#6B7280]">
            {emptyText}
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[420px] flex-col gap-5">
            {courses.map((course) => (
              <OnlineCourseCard
                key={course.id}
                course={course}
                isArabic={isArabic}
                currency={currency}
                href={onlineCourseHref(course)}
                t={t}
                className="w-full"
              />
            ))}
          </div>
        )}
      </main>

      <MobileFooter />
      <MobileBottomNav />
    </div>
  );
}
