import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";

export const metadata = {
  title: "Summer Programs",
  description: "Browse English summer programs and camps on CourseEnglish.com.",
};

export default async function SummerProgramsPage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";

  const View = isMobileRequest(userAgent)
    ? (await import("@/components/mobile/mobile-summer-programs")).default
    : (await import("@/components/desktop/desktop-summer-programs")).default;

  return <View />;
}
