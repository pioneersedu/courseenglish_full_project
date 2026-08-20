"use client";

import CounselorDesktopDashboard from "@/components/counselor/desktop/counselor-desktop-dashboard";
import MobileCounselorDashboard from "@/components/counselor/mobile/mobile-counselor-dashboard";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function CounselorDashboard() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <CounselorDesktopDashboard />;
  }

  return <MobileCounselorDashboard />;
}
