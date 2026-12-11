import { type Metadata } from "next";
import { ClerkProvider, SignedIn, SignedOut } from "@clerk/nextjs";
import "./globals.css";
import Sidebar from "@/components/ui/sidebar";
import Providers from "@/components/common/Providers";
import Adsense from "@/components/common/Adsense";
import { body } from "@/components/ui/comic";
import { clerkAppearance } from "@/lib/clerk-appearance";
import PushPrompt from "@/components/notifications/PushPrompt";

export const metadata: Metadata = {
  title: "HatComics - هات كوميكس | Ultimate Comic Book Community Platform",
  description:
    "انضم إلى هات كوميكس (HatComics)، أفضل منصة كوميكس عربية لمحبي القصص المصورة. اكتب المراجعات، شارك المنشورات، واكتشف كوميكس رائعة جديدة. عالم الكوميكس المثالي ينتظرك!",
  keywords:
    "هات كوميكس, كوميكس, كوميكس عربي, قصص مصورة, مراجعات كوميكس, مجتمع كوميكس, HatComics, Hat Comics, comic book platform, comic reviews, comic community, Arabic comics, كتب مصورة, قصص مصورة عربية",
  alternates: {
    canonical: "https://hat-comics.com",
  },
  icons: [
    { rel: "icon", url: "/hatcomics.png" },
    { rel: "shortcut icon", url: "/hatcomics.png" },
    { rel: "apple-touch-icon", url: "/hatcomics.png" },
  ],
  openGraph: {
    title: "HatComics - هات كوميكس | Ultimate Comic Book Community",
    description:
      "انضم إلى هات كوميكس (HatComics)، أفضل منصة كوميكس عربية لمحبي القصص المصورة. اكتب المراجعات، شارك المنشورات، واكتشف كوميكس رائعة جديدة. عالم الكوميكس المثالي ينتظرك!",
    url: "https://hat-comics.com",
    siteName: "HatComics",
    locale: "ar_EG",
    alternateLocale: "en_US",
    type: "website",
    images: [
      {
        url: `/hatcomics.png`,
        width: 1024,
        height: 1024,
        alt: "HatComics - هات كوميكس",
      },
    ],
  },
};

// Site-wide JSON-LD, rendered in <head>. (Not exported: layouts may only
// export Next.js config like `metadata`.) No SearchAction: there is no /search page.
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "HatComics - هات كوميكس",
  alternateName: ["Hat Comics", "هات كوميكس", "كوميكس"],
  url: "https://hat-comics.com",
  description: "أفضل منصة كوميكس عربية لمحبي القصص المصورة",
  inLanguage: ["ar", "en"],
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
      <html lang="en">
        <head>
          <meta
            name="google-adsense-account"
            content="ca-pub-8123628805164111"
          ></meta>
          <Adsense />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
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
                <div className="ml-0 md:ml-64 min-h-screen">
                  <div>{children}</div>
                </div>
                <PushPrompt />
              </SignedIn>
            </main>
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
