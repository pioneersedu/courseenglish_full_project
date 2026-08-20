"use client";

import { useLocale } from "@/components/providers/locale-provider";

export default function AccommodationSummerNoticeModal({ open, onConfirm }) {
  const { language, direction, t } = useLocale();
  const isArabic = language === "ar";
  const l = (key, fallback) => t(`pages.institute_details.${key}`, fallback);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[221] flex items-center justify-center p-4"
      dir={direction}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label={l("close", "Close")}
        className="absolute inset-0 bg-[#0f172a]/45"
        onClick={onConfirm}
      />

      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <p className={`text-sm leading-relaxed text-[#102233] ${isArabic ? "text-right" : "text-left"}`}>
          {l(
            "summerAccommodationNotice",
            isArabic
              ? "بسبب موسم الصيف هناك طلب عالي جدا على السكن. ولكن يمكنك اكمال طلب حجزك وسوف ناكد من توفر السكن مباشرة عبر الواتساب."
              : "Due to high season, accommodation during summer is subject to final availability checks and we inform you shortly by WhatsApp."
          )}
        </p>

        <button
          type="button"
          onClick={onConfirm}
          className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#0070CD] px-4 py-3 text-[15px] font-semibold text-white transition hover:bg-[#005fa8]"
        >
          {l("summerAccommodationNoticeOk", isArabic ? "حسناً" : "OK")}
        </button>
      </div>
    </div>
  );
}
