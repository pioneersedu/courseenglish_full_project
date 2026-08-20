import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";

export const metadata = {
  title: "Contact Us",
  description: "Contact CourseEnglish.com for help choosing and booking English language courses.",
};

export default async function ContactUsPage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";
  const isMobile = isMobileRequest(userAgent);

  if (isMobile) {
    const MobileContact = (await import("@/components/mobile/mobile-contact")).default;
    return <MobileContact />;
  }

  const DesktopContact = (await import("@/components/desktop/desktop-contact")).default;
  return (
    <div className="flex min-h-screen flex-col">
      <DesktopHeader />
      <main className="flex-1">
        <DesktopContact />
      </main>
      <DesktopFooter />
    </div>
  );
}
