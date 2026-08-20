"use client";

import { useMemo } from "react";
import MobileHeader from "@/components/mobile/mobile-header";
import MobileFooter from "@/components/mobile/mobile-footer";
import MobileBottomNav from "@/components/mobile/mobile-bottom-nav";
import SummerCampCard, { mapSummerCamp, summerCampHref } from "@/components/shared/summer-camp-card";
import { useApi } from "@/lib/api";
import { useLocale } from "@/components/providers/locale-provider";
import { useCurrency } from "@/components/providers/currency-provider";

export default function MobileSummerPrograms() {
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
        ) : programs.length === 0 ? (
          <div className="rounded-3xl border border-[#E4EDF8] bg-white p-10 text-center text-[14px] text-[#6B7280]">
            {emptyText}
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[420px] flex-col gap-5">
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
      </main>

      <MobileFooter />
      <MobileBottomNav />
    </div>
  );
}
