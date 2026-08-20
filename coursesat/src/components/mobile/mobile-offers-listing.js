"use client";

import MobileLanguageInstitutes from "@/components/mobile/mobile-language-institutes";

export default function MobileOffersListing() {
  return (
    <MobileLanguageInstitutes
      basePath="/offers"
      offersOnly
      pageKey="offers"
    />
  );
}
