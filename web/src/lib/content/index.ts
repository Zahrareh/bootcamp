/**
 * The only door to editorial content (blog posts, FAQ). Pages import from here and nowhere else.
 *
 * To connect a CMS: write a ContentSource that fetches from it (see local/index.ts for the
 * shape), map its fields onto the types in types.ts, and change `source` below. Nothing in
 * app/ needs to change. If the CMS can publish without a deploy, add `export const revalidate`
 * to the blog routes or call revalidatePath from a CMS webhook.
 */
import { localSource } from "./local/index.ts";
import type { Block, ContentSource, Faq, Post, PostSummary } from "./types.ts";

export type { Block, Faq, Post, PostSummary } from "./types.ts";

const source: ContentSource = localSource;

const words = (blocks: Block[]): number =>
  blocks.map((block) => ("items" in block ? block.items.join(" ") : block.text)).join(" ").split(/\s+/).length;

const summarize = ({ body, ...post }: Post): PostSummary =>
  ({ ...post, readingMinutes: Math.max(1, Math.round(words(body) / 200)) });

/** Newest first. */
export async function getPosts(): Promise<PostSummary[]> {
  const posts = await source.posts();
  return posts.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt)).map(summarize);
}

export async function getPost(slug: string): Promise<(Post & { readingMinutes: number }) | null> {
  const post = (await source.posts()).find((item) => item.slug === slug);
  return post ? { ...post, readingMinutes: summarize(post).readingMinutes } : null;
}

export async function getPostSlugs(): Promise<string[]> {
  return (await source.posts()).map((post) => post.slug);
}

export async function getFaqs(): Promise<Faq[]> {
  return source.faqs();
}
