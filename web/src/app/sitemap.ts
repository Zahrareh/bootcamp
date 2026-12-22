import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";
import { listGarments } from "@/lib/store";

/** Built per request, because listed dresses change without a deploy. */
export const dynamic = "force-dynamic";

const GUIDES = ["/how-it-works", "/lend", "/faq", "/rules", "/blog"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...GUIDES.map((path) => ({ url: absoluteUrl(path), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`), lastModified: post.updatedAt ?? post.publishedAt,
      changeFrequency: "yearly" as const, priority: 0.6,
    })),
    ...listGarments({}, Date.now()).map((garment) => ({
      url: absoluteUrl(`/garments/${garment.id}`), changeFrequency: "weekly" as const, priority: 0.8,
      images: garment.photos.slice(0, 1).map((photo) => absoluteUrl(`/photos/${photo}`)),
    })),
  ];
}
