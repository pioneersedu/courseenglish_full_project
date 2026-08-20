"use client";

import { useEffect, useRef, useState } from "react";

const ITEM_HEIGHT_PX = 40;

export default function HeroDropdown({
  label,
  placeholder,
  options = [],
  scroll = false,
  maxVisibleItems = 8,
  onSelect,
  selectedValue,
  variant = "default",
  forceOpen = false,
}) {
  const [internalValue, setInternalValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const detailsRef = useRef(null);

  const isControlled = selectedValue !== undefined;
  const currentVal = isControlled ? selectedValue : internalValue;

  useEffect(() => {
    if (!forceOpen || !detailsRef.current) return;
    detailsRef.current.open = true;
    setIsOpen(true);
  }, [forceOpen]);

  const getOptionLabel = (val) => {
    if (val === null || val === undefined || val === "") return "";
    const found = options.find((opt) => (typeof opt === "object" ? opt.value : opt) === val);
    if (found) return typeof found === "object" ? found.label : found;
    return String(val);
  };

  const displayLabel = getOptionLabel(currentVal);

  useEffect(() => {
    const handleClick = (event) => {
      const el = detailsRef.current;
      if (!el) return;
      if (!el.contains(event.target)) {
        if (el.open) {
          el.open = false;
          setIsOpen(false);
        }
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const handleSelect = (option) => {
    const val = typeof option === "object" ? option.value : option;

    onSelect?.(option);

    if (!isControlled) {
      setInternalValue(val);
    }

    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
    setIsOpen(false);
  };

  const listMaxHeight =
    scroll && maxVisibleItems > 0 ? `${maxVisibleItems * ITEM_HEIGHT_PX}px` : undefined;

  return (
    <details
      ref={detailsRef}
      className={`relative ${isOpen ? "z-50" : "z-0"}`}
      onToggle={(e) => setIsOpen(e.currentTarget.open)}
    >
      <summary
        className={
          variant === "sidebar"
            ? `block w-full cursor-pointer rounded-2xl border bg-white px-5 py-4 shadow-sm transition list-none [&::-webkit-details-marker]:hidden hover:border-gray-300 ${
                isOpen ? "border-blue-300 ring-2 ring-blue-100" : "border-gray-200"
              }`
            : variant === "borderless"
            ? "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 bg-transparent transition list-none [&::-webkit-details-marker]:hidden"
            : variant === "compact"
            ? `flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2.5 transition list-none [&::-webkit-details-marker]:hidden ${
                isOpen ? "border-blue-300 ring-2 ring-blue-100" : "border-[#F6F8FA] shadow-sm"
              }`
            : `flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white px-8 py-3 2xl:py-4 sm:px-5 transition list-none [&::-webkit-details-marker]:hidden ${
                isOpen ? "border-blue-300 ring-2 ring-blue-100" : "border-[#F6F8FA] shadow-sm"
              }`
        }
        style={{ listStyle: "none" }}
      >
        {variant === "sidebar" ? (
          <>
            <span className="block text-[12px] font-medium text-slate-500 text-start">{label}</span>
            <span
              className={`mt-1.5 block text-[14px] text-start ${
                displayLabel ? "text-[#102233]" : "text-slate-400"
              }`}
            >
              {displayLabel || placeholder}
            </span>
          </>
        ) : variant === "compact" ? (
          <div className="min-w-0 flex flex-1 items-center justify-between gap-2 text-start">
            <span className="truncate whitespace-nowrap text-[13px] font-normal text-black">{label}</span>
            <span
              className={`shrink-0 whitespace-nowrap text-[13px] ${
                displayLabel ? "text-slate-700" : "text-slate-400"
              }`}
            >
              {displayLabel || placeholder}
            </span>
          </div>
        ) : (
          <div className="min-w-0 flex flex-col text-start">
            <span className="truncate whitespace-nowrap text-[13px] font-normal text-black sm:text-sm">{label}</span>
            <span
              className={`mt-1 truncate whitespace-nowrap text-[13px] sm:text-sm ${
                displayLabel ? "text-slate-700" : "text-slate-400"
              }`}
            >
              {displayLabel || placeholder}
            </span>
          </div>
        )}
      </summary>

      <div
        className={`absolute left-0 z-[100] mt-2 w-full rounded-2xl border border-[#E6EEF7] bg-white p-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)] ${
          scroll ? "overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-gray-200" : ""
        }`}
        style={listMaxHeight ? { maxHeight: listMaxHeight } : undefined}
      >
        {options.map((option, idx) => {
          const optLabel = typeof option === "object" ? option.label : option;
          const optValue = typeof option === "object" ? option.value : option;
          const isSelected = currentVal === optValue;

          return (
            <button
              key={optValue ?? idx}
              type="button"
              onClick={() => handleSelect(option)}
              className={`w-full rounded-xl px-3 py-2.5 text-sm text-start transition ${
                isSelected
                  ? "bg-[#EAF2FF] font-medium text-[#0057B7]"
                  : "font-normal text-slate-600 hover:bg-[#F3F6FA] hover:text-slate-800"
              }`}
            >
              {optLabel}
            </button>
          );
        })}
      </div>
    </details>
  );
}
