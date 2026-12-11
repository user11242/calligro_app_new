import type { Metadata } from "next";
import { Inter, Outfit, Playfair_Display, Aref_Ruqaa, Amiri, Marhey } from "next/font/google";
import "./globals.css";
import { SITE_URL, SITE_NAME, HOME_TITLE, HOME_DESCRIPTION, OG_IMAGE, BRAND_PROFILES } from "@/shared/seo/site";
import JsonLd from "@/shared/seo/JsonLd";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });
const arefRuqaa = Aref_Ruqaa({ weight: ["400", "700"], subsets: ["arabic"], variable: "--font-aref-ruqaa" });
const amiri = Amiri({ weight: ["400", "700"], subsets: ["arabic"], variable: "--font-amiri" });
const marhey = Marhey({ weight: ["300", "400", "500", "600", "700"], subsets: ["arabic"], variable: "--font-marhey" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: "%s | كاليغرو Calligro",
  },
  description: HOME_DESCRIPTION,
  applicationName: "Calligro",
  keywords: ["تعلم الخط العربي", "دورات الخط العربي", "خط الرقعة", "خط النسخ", "خط الديواني", "خط الثلث", "دورة خط عربي أونلاين", "Arabic calligraphy course", "Calligro"],
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 800, height: 600, alt: "Calligro Academy" }],
    locale: "ar_AR",
    alternateLocale: ["en_US", "tr_TR"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
  icons: {
    icon: "/assets/images/Logo.png",
    shortcut: "/assets/images/Logo.png",
    apple: "/assets/images/Logo.png",
  },
};

/** Who we are, for Google (the academy and the site search). */
const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#org`,
      name: "Calligro Academy",
      alternateName: ["كاليغرو", "أكاديمية كاليغرو", "Calligro"],
      url: SITE_URL,
      logo: `${SITE_URL}${OG_IMAGE}`,
      email: "calligro.team@gmail.com",
      sameAs: Object.values(BRAND_PROFILES),
      description: HOME_DESCRIPTION,
    },
    {
      "@type": "MobileApplication",
      name: "Calligro: Learn Calligraphy – كاليغرو",
      operatingSystem: "iOS, Android",
      applicationCategory: "EducationalApplication",
      installUrl: [BRAND_PROFILES.appStore, BRAND_PROFILES.googlePlay],
      publisher: { "@id": `${SITE_URL}/#org` },
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "كاليغرو Calligro",
      alternateName: ["Calligro Academy", "أكاديمية كاليغرو", "كاليغرو"],
      url: SITE_URL,
      inLanguage: "ar",
      publisher: { "@id": `${SITE_URL}/#org` },
    },
  ],
};

import { LocaleProvider } from "@/shared/i18n/LocaleContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${inter.variable} ${outfit.variable} ${playfair.variable} ${arefRuqaa.variable} ${amiri.variable} ${marhey.variable} font-sans antialiased`}>
        <JsonLd data={SITE_JSON_LD} />
        <LocaleProvider>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
