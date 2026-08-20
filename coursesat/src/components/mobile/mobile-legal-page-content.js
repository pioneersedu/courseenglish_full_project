"use client";

import { useLocale } from "@/components/providers/locale-provider";

function MobileLegalSection({ section }) {
  if (!section) return null;

  return (
    <section className="space-y-3 text-start">
      <h2 className="text-[17px] font-bold leading-snug text-[#102233]">{section.title}</h2>
      {Array.isArray(section.paragraphs)
        ? section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="text-[15px] leading-[1.8] text-[#64748B]">
              {paragraph}
            </p>
          ))
        : null}
      {Array.isArray(section.items) && section.items.length > 0 ? (
        <ul className="list-disc space-y-2.5 ps-5 text-[15px] leading-[1.8] text-[#64748B] marker:text-[#64748B]">
          {section.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function MobileLegalPageContent({ pageKey }) {
  const { direction, messages } = useLocale();
  const page = messages?.pages?.[pageKey] ?? {};
  const sections = Array.isArray(page.sections) ? page.sections : [];

  return (
    <div className="pb-4 pt-2" dir={direction}>
      <h1 className="mb-8 text-[30px] font-bold leading-[1.25] text-[#102233]">{page.title}</h1>

      <div className="space-y-8">
        {sections.map((section) => (
          <MobileLegalSection
            key={`${section.title}-${section.paragraphs?.[0] || ""}`}
            section={section}
          />
        ))}
      </div>
    </div>
  );
}
