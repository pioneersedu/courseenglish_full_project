export const SITE_NAME = "CourseEnglish";
export const SITE_URL = "https://courseenglish.com";
export const SITE_CONTACT_EMAIL = "booking@courseenglish.com";
export const SITE_DESCRIPTION =
  "Compare accredited English language schools, summer programs, and online courses worldwide. Book with confidence on CourseEnglish.com.";

export const siteMetadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: SITE_NAME,
    siteName: SITE_NAME,
    type: "website",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};
