import type { Metadata } from "next";
import { brand } from "../config/brand.ts";

/** Set SITE_URL in production; canonical links, the sitemap and social cards are built from it. */
export const siteUrl = new URL(process.env.SITE_URL ?? "http://localhost:3000");

/** app/opengraph-image.png, rendered by scripts/og/render.sh. */
export const SITE_IMAGE = "/opengraph-image.png";

export const absoluteUrl = (path: string): string => new URL(path, siteUrl).toString();

/**
 * Metadata for a public page. Next.js replaces `openGraph` as a whole when a page
 * sets it, so every page builds it here and keeps the shared fields.
 */
export function pageMetadata({ title, description, path, type = "website", images, published, modified, authors }: {
  title?: string; description: string; path: string; type?: "website" | "article";
  images?: { url: string; alt: string }[]; published?: string; modified?: string; authors?: string[];
}): Metadata {
  // A page that sets openGraph loses the file-based opengraph-image, so name it explicitly.
  const shared = images ?? [{ url: SITE_IMAGE, alt: `${brand.name}؛ ${brand.tagline}` }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type, locale: "fa_IR", siteName: brand.name, url: path, title: title ?? brand.name, description,
      images: shared,
      ...(type === "article" && { publishedTime: published, modifiedTime: modified ?? published, authors }),
    },
    twitter: { card: "summary_large_image", title: title ?? brand.name, description, images: shared },
  };
}

/** Pages that belong to one person, or are only steps of a task. */
export const privatePage: Metadata = { robots: { index: false, follow: false } };

/** JSON-LD for a <script> tag. Escapes "<" so text from content cannot close the tag. */
export const jsonLd = (data: object): string => JSON.stringify(data).replace(/</g, "\\u003c");
