import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";

export const metadata = {
  title: "About Us",
  description: "Learn about CourseEnglish.com and how we help you choose the right English language institute.",
};

export default async function AboutUsPage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";
  const isMobile = isMobileRequest(userAgent);

  if (isMobile) {
    const MobileAbout = (await import("@/components/mobile/mobile-about")).default;
    return <MobileAbout />;
  }

  const DesktopAbout = (await import("@/components/desktop/desktop-about")).default;
  return (
    <div className="flex min-h-screen flex-col">
      <DesktopHeader />
      <main className="flex-1">
        <DesktopAbout />
      </main>
      <DesktopFooter />
    </div>
  );
}
