"use client";

import CounselorDesktopShell from "@/components/counselor/desktop/counselor-desktop-shell";
import MobileCounselorShell from "@/components/counselor/mobile/mobile-counselor-shell";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function CounselorShell({ children }) {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <CounselorDesktopShell>{children}</CounselorDesktopShell>;
  }

  return <MobileCounselorShell>{children}</MobileCounselorShell>;
}
