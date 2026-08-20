import { headers } from "next/headers";

import { isMobileRequest } from "@/lib/device";

export const metadata = {
  title: {
    absolute: "CourseEnglish",
  },
  description:
    "Compare accredited English language schools, summer programs, and online courses worldwide on CourseEnglish.com.",
};

export default async function HomePage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";

  const View = isMobileRequest(userAgent)
    ? (await import("@/components/mobile/mobile-home")).default
    : (await import("@/components/desktop/desktop-home")).default;

  return <View />;
}
