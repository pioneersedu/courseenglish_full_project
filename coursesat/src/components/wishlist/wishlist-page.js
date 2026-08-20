"use client";

import MobileWishlistPage from "@/components/wishlist/mobile-wishlist-page";
import StudentDesktopWishlist from "@/components/student/desktop/student-desktop-wishlist";
import { useIsDesktop } from "@/hooks/use-is-desktop";

export default function WishlistPage() {
  const isDesktop = useIsDesktop(false);

  if (isDesktop) {
    return <StudentDesktopWishlist />;
  }

  return <MobileWishlistPage />;
}
