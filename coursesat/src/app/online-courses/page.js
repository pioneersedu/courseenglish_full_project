import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";

export const metadata = {
  title: "Online Courses",
  description: "Browse and book online English courses on CourseEnglish.com.",
};

export default async function OnlineCoursesPage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";

  const View = isMobileRequest(userAgent)
    ? (await import("@/components/mobile/mobile-online-courses")).default
    : (await import("@/components/desktop/desktop-online-courses")).default;

  return <View />;
}
