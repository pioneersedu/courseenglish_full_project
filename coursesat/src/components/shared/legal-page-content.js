"use client";

import { useLocale } from "@/components/providers/locale-provider";

function LegalSection({ section }) {
  if (!section) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-[18px] font-bold text-[#102233]">{section.title}</h2>
      {Array.isArray(section.paragraphs)
        ? section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-[15px] leading-[1.75] text-[#475569]">
              {paragraph}
            </p>
          ))
        : null}
      {Array.isArray(section.items) && section.items.length > 0 ? (
        <ul className="list-disc space-y-2 ps-5 text-[15px] leading-[1.75] text-[#475569]">
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function LegalPageContent({ pageKey }) {
  const { direction, messages } = useLocale();
  const page = messages?.pages?.[pageKey] ?? {};
  const sections = Array.isArray(page.sections) ? page.sections : [];

  return (
    <div className="bg-gradient-to-b from-[#E6F0FF] via-[#F5F9FD] to-white pb-12 pt-8" dir={direction}>
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="mb-8 text-start text-[25px] font-bold leading-tight text-[#102233]">
          {page.title}
        </h1>

        <div className="space-y-8">
          {sections.map((section) => (
            <LegalSection key={`${section.title}-${section.paragraphs?.[0] || ""}`} section={section} />
          ))}
        </div>
      </div>
    </div>
  );
}
