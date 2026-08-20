import { headers } from "next/headers";
import { isMobileRequest } from "@/lib/device";
import DesktopHeader from "@/components/desktop/desktop-header";
import DesktopFooter from "@/components/desktop/desktop-footer";
import WishlistPage from "@/components/wishlist/wishlist-page";

export const metadata = {
  title: "Wishlist",
  description: "View and manage your saved language institutes and courses on CourseEnglish.com.",
};

export default async function WishlistRoutePage() {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? "";
  const isMobile = isMobileRequest(userAgent);

  if (isMobile) {
    return <WishlistPage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DesktopHeader />
      <main className="mx-auto w-full flex-1 px-10 xl:px-20 py-8">
        <WishlistPage />
      </main>
      <DesktopFooter />
    </div>
  );
}
