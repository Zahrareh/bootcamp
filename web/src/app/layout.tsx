import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "vazirmatn/Vazirmatn-Variable-font-face.css";
import "./tokens.css";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { brand } from "@/config/brand";
import { siteUrl } from "@/lib/seo";

const description = "لباس مجلسی را برای یک مراسم از کمد یک نفر دیگر اجاره کنید، یا لباس خودتان را اجاره بدهید. ودیعه، خشکشویی و خسارت از قبل قانون روشن دارند.";

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: `${brand.name}؛ ${brand.tagline}`, template: `%s | ${brand.name}` },
  description,
  applicationName: brand.name,
  openGraph: { type: "website", locale: "fa_IR", siteName: brand.name, description },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf6f1" };

/**
 * Only what every page shares. The header lives in the (app) and (site) layouts,
 * because only (app) pages read the session; (site) pages stay static.
 */
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
