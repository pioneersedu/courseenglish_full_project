"use client";

import DesktopLanguageInstitutes from "@/components/desktop/desktop-language-institutes";

export default function DesktopOffersListing() {
  return (
    <DesktopLanguageInstitutes
      basePath="/offers"
      offersOnly
      pageKey="offers"
    />
  );
}
