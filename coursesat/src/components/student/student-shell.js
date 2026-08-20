"use client";

import StudentDesktopShell from "@/components/student/desktop/student-desktop-shell";
import MobileStudentShell from "@/components/student/mobile/mobile-student-shell";
import { StudentReferralProgramProvider } from "@/hooks/use-student-referral-program";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function StudentShell({ children }) {
  const isDesktop = useIsDesktop(false);

  const shell = isDesktop ? (
    <StudentDesktopShell>{children}</StudentDesktopShell>
  ) : (
    <MobileStudentShell>{children}</MobileStudentShell>
  );

  return <StudentReferralProgramProvider>{shell}</StudentReferralProgramProvider>;
}
