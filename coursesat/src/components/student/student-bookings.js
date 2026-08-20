"use client";

import StudentDesktopBookings from "@/components/student/desktop/student-desktop-bookings";
import MobileStudentBookings from "@/components/student/mobile/mobile-student-bookings";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function StudentBookings() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <StudentDesktopBookings />;
  }

  return <MobileStudentBookings />;
}
