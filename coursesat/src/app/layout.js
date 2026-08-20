import localFont from "next/font/local";
import Script from "next/script";
import { cookies } from "next/headers";

import { LocaleProvider } from "@/components/providers/locale-provider";
import { CurrencyProvider } from "@/components/providers/currency-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { InteractionsProvider } from "@/lib/interactions";
import ReferralCapture from "@/components/shared/referral-capture";
import { isRtlLanguage } from "@/lib/locale";
import { siteMetadata } from "@/lib/site-metadata";

import "./globals.css";

const CLARITY_PROJECT_ID = "xsx0gq8has";

const graphikArabic = localFont({
  src: [
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Thin.woff2",
      weight: "100",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Extralight.woff2",
      weight: "200",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Semibold.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Super.woff2",
      weight: "800",
      style: "normal",
    },
    {
      path: "../../public/fonts/graphik-arabic/GraphikArabic-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-graphik-arabic",
  display: "swap",
});

export const metadata = siteMetadata;

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const savedLocale = cookieStore.get("locale")?.value;
  const language = savedLocale === "en" ? "en" : "ar";
  const direction = isRtlLanguage(language) ? "rtl" : "ltr";

  return (
    <html lang={language} dir={direction} className={graphikArabic.variable}>
      <body>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");`}
        </Script>
        <LocaleProvider initialLanguage={language}>
          <CurrencyProvider>
            <ToastProvider>
              <InteractionsProvider>
                <ReferralCapture />
                {children}
              </InteractionsProvider>
            </ToastProvider>
          </CurrencyProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
