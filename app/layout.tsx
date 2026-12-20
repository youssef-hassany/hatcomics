import { type Metadata } from "next";
import { ClerkProvider, SignedIn, SignedOut } from "@clerk/nextjs";
import "./globals.css";
import Sidebar from "@/components/ui/sidebar";
import { BOTTOM_NAV_SPACE } from "@/components/nav/navSpace";
import Providers from "@/components/common/Providers";
import Adsense from "@/components/common/Adsense";
import { body } from "@/components/ui/comic";
import { bodyAr, displayAr } from "@/components/ui/comic/fonts-ar";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { SITE_DESCRIPTION, SITE_NAME, SITE_NAME_AR, SITE_URL, pageMetadata } from "@/lib/seo";
import PushPrompt from "@/components/notifications/PushPrompt";
import ClaimModal from "@/components/badges/ClaimModal";

// Site-wide defaults. No canonical here: it would be inherited by every page
// without its own and mark them all as copies of the homepage.
const defaults = pageMetadata({
  title: `${SITE_NAME} (${SITE_NAME_AR})`,
  description: SITE_DESCRIPTION,
  path: "/",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} (${SITE_NAME_AR}) | Comic reviews, reading orders & book clubs`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "HatComics",
    "Hat Comics",
    "هات كوميكس",
    "كوميكس",
    "كوميكس عربي",
    "قصص مصورة",
    "مراجعات كوميكس",
    "comic reviews",
    "comic reading order",
    "comic book club",
    "Arabic comics community",
  ],
  icons: [
    { rel: "icon", url: "/hatcomics.png" },
    { rel: "shortcut icon", url: "/hatcomics.png" },
    { rel: "apple-touch-icon", url: "/hatcomics.png" },
  ],
  openGraph: defaults.openGraph,
  twitter: defaults.twitter,
  // Search Console and Bing Webmaster Tools ownership tags; set at build time.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      afterSignOutUrl="/"
      signInFallbackRedirectUrl="/home"
      signUpFallbackRedirectUrl="/home"
      appearance={clerkAppearance}
    >
      <html lang="en" className={`${displayAr.variable} ${bodyAr.variable}`}>
        <head>
          <meta
            name="google-adsense-account"
            content="ca-pub-8123628805164111"
          ></meta>
          <Adsense />
        </head>
        <body
          className={`${body.className} antialiased bg-[#101014] text-zinc-100 relative`}
        >
          <Providers>
            <Sidebar />

            <main>
              <SignedOut>
                <div>{children}</div>
              </SignedOut>

              <SignedIn>
                {/* Room for the phone bottom bar so it never covers the end of a page */}
                <div className={`ml-0 md:ml-64 min-h-screen ${BOTTOM_NAV_SPACE}`}>
                  <div>{children}</div>
                </div>
                <PushPrompt />
                <ClaimModal name="doctor-doom" />
              </SignedIn>
            </main>
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
