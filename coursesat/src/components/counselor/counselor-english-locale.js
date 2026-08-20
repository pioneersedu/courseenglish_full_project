"use client";

import { LocaleProvider } from "@/components/providers/locale-provider";

/** Counselor portal is English-only (LTR); does not change the site locale cookie permanently beyond the session in the nested provider. */
export default function CounselorEnglishLocale({ children }) {
  return (
    <LocaleProvider initialLanguage="en" locked>
      {children}
    </LocaleProvider>
  );
}
