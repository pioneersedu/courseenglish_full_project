"use client";

import { useMemo } from "react";
import { useApi } from "@/lib/api";
import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";
import SummerCampCard, { mapSummerCamp, summerCampHref } from "@/components/shared/summer-camp-card";

export default function DesktopSummerPrograms() {
  const { data, loading } = useApi("/courseenglish/summer-programs");
  const { language, direction, t } = useLocale();
  const { currency } = useCurrency();
  const isArabic = language === "ar";

  const programs = useMemo(
    () => (data?.summer_camps ?? []).map((camp) => mapSummerCamp(camp, isArabic)),
    [data?.summer_camps, isArabic],
  );

  const heading = t("pages.summer_programs.hero.heading");
  const subheading = t("pages.summer_programs.hero.subheading");
  const emptyText = t("pages.summer_programs.results.empty", "No summer programs available yet.");

  return (
    <main className="min-h-screen bg-[#EEF4FB]" dir={direction}>
      <DesktopHeader />
      <div className="px-6 py-10 md:px-10 xl:px-20 2xl:px-40">
        <div className="mb-10 text-center">
          <h1 className="text-[32px] font-bold text-[#111827] leading-[1.3] sm:text-[40px]">{heading}</h1>
          <p className="mt-3 max-w-2xl mx-auto text-lg text-slate-500">{subheading}</p>
        </div>

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1F63AE] border-t-transparent" />
          </div>
        ) : programs.length === 0 ? (
          <div className="rounded-3xl border border-[#E4EDF8] bg-white p-12 text-center text-slate-500">
            {emptyText}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {programs.map((program) => (
              <SummerCampCard
                key={program.id}
                program={program}
                isArabic={isArabic}
                currency={currency}
                href={summerCampHref(program)}
                t={t}
                className="w-full"
              />
            ))}
          </div>
        )}
      </div>
      <DesktopFooter />
    </main>
  );
}
