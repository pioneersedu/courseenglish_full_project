"use client";

import MobileStudentWishlist from "@/components/student/mobile/mobile-student-wishlist";
import StudentDesktopWishlist from "@/components/student/desktop/student-desktop-wishlist";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function StudentWishlist() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <StudentDesktopWishlist />;
  }

  return <MobileStudentWishlist />;
}
