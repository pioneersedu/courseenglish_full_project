"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarAlt, faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/components/providers/locale-provider";
import { formatKsaDate, ksaTodayYmd } from "@/lib/ksa-time";

const EN_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseBirthDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatBirthDateValue(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isPastDate(date) {
  const ymd = formatBirthDateValue(date);
  if (!ymd) return false;
  return ymd < ksaTodayYmd();
}

export default function BirthDatePicker({
  value = "",
  onChange,
  label,
  placeholder = "Select date of birth",
  className = "",
  variant = "default",
}) {
  const { language, direction } = useLocale();
  const isArabic = language === "ar";
  const isRtl = direction === "rtl";

  const parsed = parseBirthDate(value);
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => parsed || new Date(2000, 0, 1));
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (parsed) setViewDate(parsed);
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: currentYear - 1940 + 1 }, (_, i) => currentYear - i);
  }, []);

  const monthOptions = useMemo(() => {
    if (isArabic) {
      return Array.from({ length: 12 }, (_, i) => ({
        value: i,
        label: new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { month: "long" }).format(new Date(2024, i, 1)),
      }));
    }
    return EN_MONTHS.map((name, i) => ({ value: i, label: name }));
  }, [isArabic]);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDayColumn = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();

  const displayValue = value ? formatKsaDate(value, language) : "";

  const handleSelectDay = (day) => {
    const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    if (!isPastDate(date)) return;
    onChange?.(formatBirthDateValue(date));
    setIsOpen(false);
  };

  const isProfile = variant === "profile";
  const labelClass = isProfile
    ? `mb-2 block text-[13px] font-medium text-[#102233] ${isRtl ? "text-right" : "text-left"}`
    : `mb-1.5 block text-xs text-slate-500 ${isRtl ? "text-right" : "text-left"}`;
  const buttonClass = isProfile
    ? `flex w-full h-[52px] items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 text-[15px] text-slate-800 shadow-[0_1px_3px_rgba(16,34,51,0.04)] outline-none transition hover:border-slate-300 focus:border-[#0070CD] focus:ring-1 focus:ring-[#0070CD]/25 ${isRtl ? "text-right" : "text-left"}`
    : `flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-slate-400 ${isRtl ? "text-right" : "text-left"}`;

  return (
    <div className={`relative ${className}`} ref={dropdownRef} dir={direction}>
      {label ? (
        <label className={labelClass}>
          {label}
        </label>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className={buttonClass}
      >
        <span className={displayValue ? "text-slate-800" : "text-slate-400"}>
          {displayValue || placeholder}
        </span>
        <FontAwesomeIcon icon={faCalendarAlt} className="shrink-0 text-slate-400" />
      </button>

      {isOpen ? (
        <>
          <button
            type="button"
            aria-label="Close calendar"
            className="fixed inset-0 z-[110]"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={`absolute top-full z-[120] mt-1.5 w-[252px] max-w-full rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl ${
              isRtl ? "right-0" : "left-0"
            }`}
          >
          <div className="mb-2 grid grid-cols-2 gap-1.5">
            <select
              value={viewDate.getFullYear()}
              onChange={(event) => setViewDate(new Date(Number(event.target.value), viewDate.getMonth(), 1))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <select
              value={viewDate.getMonth()}
              onChange={(event) => setViewDate(new Date(viewDate.getFullYear(), Number(event.target.value), 1))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800"
            >
              {monthOptions.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-slate-400">
            {(isArabic
              ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"]
              : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
            ).map((day) => (
              <div key={day} className="py-0.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: firstDayColumn }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
              const disabled = !isPastDate(date);
              const selected = parsed && formatBirthDateValue(parsed) === formatBirthDateValue(date);

              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectDay(day)}
                  className={`flex h-7 w-full items-center justify-center rounded-md text-xs transition ${
                    selected
                      ? "bg-[#1277BE] text-white"
                      : disabled
                        ? "cursor-not-allowed text-slate-300"
                        : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
              className="rounded-full p-1.5 text-xs text-slate-500 hover:bg-slate-100"
            >
              <FontAwesomeIcon icon={isRtl ? faChevronRight : faChevronLeft} />
            </button>
            <button
              type="button"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
              className="rounded-full p-1.5 text-xs text-slate-500 hover:bg-slate-100"
            >
              <FontAwesomeIcon icon={isRtl ? faChevronLeft : faChevronRight} />
            </button>
          </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
