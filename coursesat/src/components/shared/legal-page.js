import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";
import LegalPageContent from "@/components/shared/legal-page-content";

export default async function LegalPage({ pageKey }) {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";
  const isMobile = isMobileRequest(userAgent);

  if (isMobile) {
    const MobileLegalPage = (await import("@/components/mobile/mobile-legal-page")).default;
    return <MobileLegalPage pageKey={pageKey} />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <DesktopHeader />
      <main className="flex-1">
        <LegalPageContent pageKey={pageKey} />
      </main>
      <DesktopFooter />
    </div>
  );
}
