"use client";

import { useLocale } from "@/components/providers/locale-provider";

const DEFAULT_AGE_OPTIONS = [
  { label: "16", value: 16 },
  { label: "17", value: 17 },
  { label: "18+", value: 18 },
];

export default function AccommodationAgeModal({
  open,
  onClose,
  onSelect,
  options = DEFAULT_AGE_OPTIONS,
}) {
  const { language, direction, t } = useLocale();
  const isArabic = language === "ar";
  const l = (key, fallback) => t(`pages.institute_details.${key}`, fallback);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center p-4"
      dir={direction}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label={l("close", "Close")}
        className="absolute inset-0 bg-[#0f172a]/45"
        onClick={onClose}
      />

      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <h3 className={`text-base font-bold text-[#102233] ${isArabic ? "text-right" : "text-left"}`}>
          {l("selectAgeFirst", isArabic ? "اختر العمر أولاً" : "Select age first")}
        </h3>
        <p className={`mt-1 text-sm text-slate-500 ${isArabic ? "text-right" : "text-left"}`}>
          {l("selectAgeFirstSub", isArabic ? "يرجى اختيار عمر الطالب قبل اختيار السكن" : "Please choose the student age before selecting accommodation")}
        </p>

        <div className="mt-4 space-y-2">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              className="flex w-full items-center justify-center rounded-xl border border-[#E1E8F0] bg-white px-4 py-3 text-[15px] font-semibold text-[#102233] transition hover:border-[#0B5DB6] hover:bg-[#F0F7FC]"
            >
              {option.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full rounded-xl py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50"
        >
          {l("cancel", isArabic ? "إلغاء" : "Cancel")}
        </button>
      </div>
    </div>
  );
}
