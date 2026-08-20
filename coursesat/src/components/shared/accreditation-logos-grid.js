"use client";

import { useMemo, useState } from "react";

const INITIAL_VISIBLE = 3;
const SHOW_MORE_INCREMENT = 4;
const SHOW_MORE_THRESHOLD = 5;

export function getAccreditationVisibleCount(total, expandSteps = 0) {
  if (total < SHOW_MORE_THRESHOLD) {
    return total;
  }

  return Math.min(INITIAL_VISIBLE + expandSteps * SHOW_MORE_INCREMENT, total);
}

export default function AccreditationLogosGrid({
  accreditations = [],
  isArabic = false,
  showMoreLabel,
  logoClassName = "relative flex h-[36px] w-[80px] items-center justify-center rounded-[10px] border border-gray-200 bg-white p-1.5 shadow-sm transition hover:border-[#0057B7]",
  buttonClassName,
  className = "flex flex-wrap justify-start gap-3",
}) {
  const [expandSteps, setExpandSteps] = useState(0);

  const logosOnly = useMemo(
    () => accreditations.filter((acc) => Boolean(acc?.logo)),
    [accreditations],
  );

  const total = logosOnly.length;

  const visibleCount = useMemo(
    () => getAccreditationVisibleCount(total, expandSteps),
    [total, expandSteps],
  );

  const hasMore = total >= SHOW_MORE_THRESHOLD && visibleCount < total;
  const visible = logosOnly.slice(0, visibleCount);
  const loc = (en, ar) => (isArabic && ar ? ar : en);
  const label = showMoreLabel ?? (isArabic ? "+ عرض المزيد" : "+ show more");

  if (total === 0) {
    return null;
  }

  return (
    <div className={className}>
      {visible.map((acc, idx) => (
        <div key={acc.id ?? `${acc.logo}-${idx}`} className={logoClassName}>
          <img
            src={acc.logo}
            alt={loc(acc.name, acc.ar_name) || "Accreditation"}
            className="h-full w-full object-contain"
            loading="lazy" decoding="async"
          />
        </div>
      ))}
      {hasMore ? (
        <button
          type="button"
          onClick={() => setExpandSteps((steps) => steps + 1)}
          className={
            buttonClassName
            ?? `${logoClassName} cursor-pointer text-[11px] font-medium leading-tight text-[#0057B7] hover:border-[#0057B7]`
          }
          aria-label={label}
        >
          {label}
        </button>
      ) : null}
    </div>
  );
}
