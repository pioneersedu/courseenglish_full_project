"use client";

import StudentDesktopDashboard from "@/components/student/desktop/student-desktop-dashboard";
import MobileStudentDashboard from "@/components/student/mobile/mobile-student-dashboard";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function StudentDashboard() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <StudentDesktopDashboard />;
  }

  return <MobileStudentDashboard />;
}
