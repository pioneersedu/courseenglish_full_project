"use client";

import MobileAuthShell from "@/components/auth/mobile/mobile-auth-shell";
import MobileLegalPageContent from "@/components/mobile/mobile-legal-page-content";

export default function MobileLegalPage({ pageKey }) {
  return (
    <MobileAuthShell backHref="/">
      <MobileLegalPageContent pageKey={pageKey} />
    </MobileAuthShell>
  );
}
