"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useLocale } from "@/components/providers/locale-provider";
import { useCounselorApi } from "@/lib/counselor-api";

function usePortaledMenuStyle(open, triggerRef) {
  const [menuStyle, setMenuStyle] = useState(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setMenuStyle(null);
      return undefined;
    }

    const update = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const maxHeight = 240;
      const gap = 8;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const preferUp = spaceBelow < maxHeight && rect.top > spaceBelow;
      setMenuStyle({
        position: "fixed",
        left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
        width: rect.width,
        zIndex: 220,
        maxHeight,
        ...(preferUp
          ? { bottom: window.innerHeight - rect.top + gap }
          : { top: rect.bottom + gap }),
      });
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, triggerRef]);

  return menuStyle;
}

export default function StudentSourceSelect({
  value = "",
  onChange,
  label,
  placeholder = "Select source",
  className = "",
  required = false,
  allowEmpty = false,
  compact = false,
}) {
  const { language, direction } = useLocale();
  const isArabic = language === "ar";
  const isRtl = direction === "rtl";
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef(null);
  const menuStyle = usePortaledMenuStyle(open, triggerRef);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, loading, error } = useCounselorApi(`/counselor/student-sources?locale=${language}`);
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
  const triggerClass = compact
    ? `flex w-full items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none transition hover:border-slate-300 focus:border-[#1277BE] ${isRtl ? "text-right" : "text-left"}`
    : `flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition hover:border-slate-300 focus:border-slate-400 ${isRtl ? "text-right" : "text-left"}`;

  const menu =
    open && mounted && menuStyle
      ? createPortal(
          <>
            <button
              type="button"
              aria-label="Close"
              className="fixed inset-0 z-[210]"
              onClick={() => setOpen(false)}
            />
            <ul
              dir={direction}
              className="overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1 shadow-xl"
              style={menuStyle}
            >
              {error ? (
                <li className="px-4 py-6 text-center text-sm text-red-600">
                  {isArabic ? "تعذر تحميل المصادر. حدّث الصفحة." : "Could not load sources. Refresh the page."}
                </li>
              ) : (
                <>
                  {allowEmpty ? (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          onChange?.("");
                          setOpen(false);
                        }}
                        className={`flex w-full items-center px-4 py-2.5 text-sm transition hover:bg-slate-50 ${isRtl ? "text-right" : "text-left"} ${!value ? "bg-[#F0F7FF] text-[#1277BE]" : "text-slate-800"}`}
                      >
                        <span className="truncate">{placeholder}</span>
                      </button>
                    </li>
                  ) : null}
                  {options.length ? (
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
                      {isArabic ? "لا توجد مصادر" : "No sources found"}
                    </li>
                  )}
                </>
              )}
            </ul>
          </>,
          document.body,
        )
      : null;

  return (
    <div className={`relative ${className}`} dir={direction}>
      {label ? (
        <label className={`mb-1.5 block text-xs text-slate-500 ${isRtl ? "text-right" : "text-left"}`}>
          {label}
          {required ? " *" : ""}
        </label>
      ) : null}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={triggerClass}
      >
        <span className={selected ? "truncate text-slate-800" : "text-slate-400"}>
          {loading
            ? isArabic
              ? "جاري التحميل..."
              : "Loading..."
            : selected
              ? selected.label
              : placeholder}
        </span>
        <span className="text-slate-400">▾</span>
      </button>

      {menu}
    </div>
  );
}
