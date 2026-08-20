"use client";

import { useMemo, useState } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { useCounselorApi } from "@/lib/counselor-api";

export default function PartnerSourceFilter({
  value = "",
  onChange,
  label,
  allLabel = "All agents / sources",
  placeholder = "Filter by agent",
  className = "",
}) {
  const { language, direction, t } = useLocale();
  const isArabic = language === "ar";
  const isRtl = direction === "rtl";
  const [open, setOpen] = useState(false);

  const { data, loading, error } = useCounselorApi(
    `/counselor/student-sources?locale=${language}&category=partner`,
  );
  const sources = Array.isArray(data?.data) ? data.data : [];

  const options = useMemo(
    () =>
      sources.map((source) => ({
        value: String(source.id),
        label: isArabic ? source.name_ar || source.name : source.name,
      })),
    [sources, isArabic],
  );

  const selected = options.find((option) => option.value === String(value));

  return (
    <div className={`relative ${className}`} dir={direction}>
      {label ? (
        <label className={`mb-1.5 block text-xs text-slate-500 ${isRtl ? "text-right" : "text-left"}`}>
          {label}
        </label>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex min-w-[220px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition hover:border-slate-300 focus:border-slate-400 ${isRtl ? "text-right" : "text-left"}`}
      >
        <span className={selected || !value ? "truncate text-slate-800" : "text-slate-400"}>
          {loading
            ? isArabic
              ? "جاري التحميل..."
              : "Loading..."
            : selected
              ? selected.label
              : value
                ? placeholder
                : allLabel}
        </span>
        <span className="text-slate-400">▾</span>
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <ul className="absolute top-full z-50 mt-2 max-h-56 min-w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1 shadow-xl">
            <li>
              <button
                type="button"
                onClick={() => {
                  onChange?.("");
                  setOpen(false);
                }}
                className={`flex w-full items-center px-4 py-2.5 text-sm transition hover:bg-slate-50 ${isRtl ? "text-right" : "text-left"} ${!value ? "bg-[#F0F7FF] text-[#1277BE]" : "text-slate-800"}`}
              >
                <span className="truncate">{allLabel}</span>
              </button>
            </li>
            {error ? (
              <li className="px-4 py-6 text-center text-sm text-red-600">
                {t("pages.language_institutes.filters.agents_load_error")}
              </li>
            ) : options.length ? (
              options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.(option.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center px-4 py-2.5 text-sm transition hover:bg-slate-50 ${isRtl ? "text-right" : "text-left"} ${String(value) === option.value ? "bg-[#F0F7FF] text-[#1277BE]" : "text-slate-800"}`}
                  >
                    <span className="truncate">{option.label}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                {t("pages.language_institutes.filters.no_agents")}
              </li>
            )}
          </ul>
        </>
      ) : null}
    </div>
  );
}
