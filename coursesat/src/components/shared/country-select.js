"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

import { useLocale } from "@/components/providers/locale-provider";
import { useApi } from "@/lib/api";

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

export default function CountrySelect({
  value = "",
  onChange,
  label,
  placeholder = "Select nationality",
  className = "",
  variant = "default",
}) {
  const { language, direction } = useLocale();
  const isArabic = language === "ar";
  const isRtl = direction === "rtl";
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef(null);
  const menuStyle = usePortaledMenuStyle(open, triggerRef);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, loading } = useApi("/courseenglish/utilities");
  const countries = data?.countries || [];

  const options = useMemo(() => {
    const mapped = countries.map((country) => ({
      value: country.name,
      label: isArabic ? (country.ar_name || country.name) : country.name,
      flag: country.flag,
      code: String(country.country_code || "").toUpperCase(),
    }));

    return mapped.sort((a, b) => {
      const aSaudi = a.code === "SA" || /^saudi/i.test(a.value) ? 0 : 1;
      const bSaudi = b.code === "SA" || /^saudi/i.test(b.value) ? 0 : 1;
      return aSaudi - bSaudi;
    });
  }, [countries, isArabic]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) => option.label.toLowerCase().includes(term) || option.value.toLowerCase().includes(term));
  }, [options, search]);

  const selected = options.find((option) => option.value === value);
  const isProfile = variant === "profile";
  const labelClass = isProfile
    ? `mb-2 block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`
    : `mb-1.5 block text-xs text-slate-500 ${isRtl ? "text-right" : "text-left"}`;
  const buttonClass = isProfile
    ? `flex w-full h-[52px] items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[15px] shadow-[0_1px_3px_rgba(16,34,51,0.04)] outline-none transition hover:border-slate-300 focus:border-[#0070CD] focus:ring-1 focus:ring-[#0070CD]/25 ${isRtl ? "text-right" : "text-left"}`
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
            <div
              dir={direction}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
              style={menuStyle}
            >
              <div className="border-b border-slate-100 p-3">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={isArabic ? "ابحث عن الدولة" : "Search country"}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-300 ${isRtl ? "text-right" : "text-left"}`}
                  autoFocus
                />
              </div>
              <ul className="max-h-56 overflow-y-auto py-1">
                {filtered.length ? (
                  filtered.map((option) => (
                    <li key={option.value}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange?.(option.value);
                          setOpen(false);
                          setSearch("");
                        }}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-slate-50 ${isRtl ? "text-right" : "text-left"} ${value === option.value ? "bg-[#F0F7FF] text-[#1277BE]" : "text-slate-800"}`}
                      >
                        {option.flag ? (
                          <Image
                            src={option.flag}
                            alt=""
                            width={20}
                            height={14}
                            className="h-3.5 w-5 shrink-0 rounded-sm object-cover"
                            unoptimized
                          />
                        ) : null}
                        <span className="truncate">{option.label}</span>
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="px-4 py-6 text-center text-sm text-slate-500">
                    {isArabic ? "لا توجد نتائج" : "No countries found"}
                  </li>
                )}
              </ul>
            </div>
          </>,
          document.body,
        )
      : null;

  return (
    <div className={`relative ${className}`} dir={direction}>
      {label ? (
        <label className={labelClass}>
          {label}
        </label>
      ) : null}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={buttonClass}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.flag ? (
            <Image
              src={selected.flag}
              alt=""
              width={20}
              height={14}
              className="h-3.5 w-5 rounded-sm object-cover"
              unoptimized
            />
          ) : null}
          <span className={selected ? "truncate text-slate-800" : "text-slate-400"}>
            {loading ? (isArabic ? "جاري التحميل..." : "Loading...") : selected?.label || placeholder}
          </span>
        </span>
        <span className="text-slate-400">▾</span>
      </button>

      {menu}
    </div>
  );
}
