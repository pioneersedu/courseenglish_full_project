import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";
import ComparePage from "@/components/compare/compare-page";

export const metadata = {
  title: "Compare Courses",
  description: "Compare your selected language and online courses side by side on CourseEnglish.com.",
};

export default async function CompareRoutePage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";
  const isMobile = isMobileRequest(userAgent);

  if (isMobile) {
    return <ComparePage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DesktopHeader />
      <main className="flex-1">
        <ComparePage />
      </main>
      <DesktopFooter />
    </div>
  );
}
