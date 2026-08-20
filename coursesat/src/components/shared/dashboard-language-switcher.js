"use client";

import { useMemo, useRef, useState, useEffect } from "react";

import { useLocale } from "@/components/providers/locale-provider";
import { getLanguages } from "@/lib/site-nav";

/**
 * Compact EN/AR switcher for student and agent dashboard shells.
 */
export default function DashboardLanguageSwitcher({ className = "" }) {
  const { direction, language, messages, setLanguage, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const languages = useMemo(() => getLanguages(messages), [messages]);
  const active =
    languages.find((item) => item.code === language) || languages[0];
  const isRtl = direction === "rtl";

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("layouts.navbar.dropdowns.language.label", "Language")}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#102233] hover:bg-slate-50"
        dir={direction}
      >
        <img
          src={active?.flag || "/assets/flags/gb.svg"}
          alt=""
          className="h-[16px] w-[16px]"
          loading="lazy"
          decoding="async"
        />
        <span>{active?.label || "English"}</span>
      </button>

      <div
        className={`absolute z-50 mt-2 w-36 rounded-2xl bg-white text-slate-900 shadow-lg ring-1 ring-black/5 ${
          open ? "block" : "hidden"
        } ${isRtl ? "left-0" : "right-0"}`}
        role="listbox"
        dir={direction}
      >
        <div className={`space-y-1 p-2 ${isRtl ? "text-right" : "text-left"}`}>
          {languages.map((item) => (
            <button
              key={item.code}
              type="button"
              role="option"
              aria-selected={language === item.code}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                language === item.code
                  ? "bg-slate-100 font-medium"
                  : "hover:bg-slate-50"
              }`}
              onClick={() => {
                setLanguage(item.code);
                setOpen(false);
              }}
            >
              <img
                src={item.flag}
                alt=""
                className="h-[16px] w-[16px]"
                loading="lazy"
                decoding="async"
              />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
