"use client";

import MobileStudentBookingDetails from "@/components/student/mobile/mobile-student-booking-details";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function StudentBookingDetails({ reference }) {
  const isDesktop = useIsDesktop(false);
  const router = useRouter();

  useEffect(() => {
    if (isDesktop) {
      router.replace("/student/bookings");
    }
  }, [isDesktop, router]);

  if (isDesktop) {
    return <div className="py-12 text-center text-slate-500">...</div>;
  }

  return <MobileStudentBookingDetails reference={reference} />;
}
