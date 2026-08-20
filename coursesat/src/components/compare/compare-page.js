"use client";

import DesktopComparePage from "@/components/compare/desktop-compare-page";
import MobileComparePage from "@/components/compare/mobile-compare-page";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function ComparePage() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <DesktopComparePage />;
  }

  return <MobileComparePage />;
}
