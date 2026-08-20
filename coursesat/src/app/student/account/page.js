"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import MobileStudentAccountMenu from "@/components/student/mobile/mobile-student-account-menu";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function StudentAccountPage() {
  const router = useRouter();
  const isDesktop = useIsDesktop(false);

  useEffect(() => {
    if (isDesktop) {
      router.replace("/student/dashboard");
    }
  }, [isDesktop, router]);

  if (isDesktop) {
    return null;
  }

  return <MobileStudentAccountMenu />;
}
