import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

/** Personal pages are also marked noindex; this keeps crawlers from spending time on them. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/login", "/rentals", "/support", "/garments/new", "/garments/*/edit"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
