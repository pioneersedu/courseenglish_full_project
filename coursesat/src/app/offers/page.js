import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";

export const metadata = {
  title: "Offers",
  description: "Browse discounted English language courses and exclusive offers on CourseEnglish.com.",
};

export default async function OffersPage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";

  const View = isMobileRequest(userAgent)
    ? (await import("@/components/mobile/mobile-offers-listing")).default
    : (await import("@/components/desktop/desktop-offers-listing")).default;

  return <View />;
}
