"use client";

import AccreditationLogosGrid from "@/components/shared/accreditation-logos-grid";

export default function MobileInstituteDetailsAbout({
  description,
  accreditations = [],
  isArabic = false,
  aboutLabel,
  accreditedByLabel,
}) {
  const aboutText = String(description ?? "").trim();
  const hasDescription = aboutText.length > 0;
  const hasAccreditations = accreditations.length > 0;

  if (!hasDescription && !hasAccreditations) return null;

  return (
    <section className="space-y-6">
      {hasDescription ? (
        <div>
          <h2 className="mb-3 text-start text-base font-bold text-slate-900">{aboutLabel}</h2>
          <p
            className="max-h-[120px] overflow-y-auto text-start text-sm leading-7 text-slate-600 scrollbar-thin"
            dir={isArabic ? "rtl" : "ltr"}
          >
            {aboutText}
          </p>
        </div>
      ) : null}

      {hasAccreditations ? (
        <div>
          <h2 className="mb-3 text-start text-base font-bold text-slate-900">{accreditedByLabel}</h2>
          <AccreditationLogosGrid
            accreditations={accreditations}
            isArabic={isArabic}
            logoClassName="flex h-9 w-[72px] items-center justify-center rounded-[10px] border border-gray-200 bg-white p-1.5 shadow-sm"
          />
        </div>
      ) : null}
    </section>
  );
}
