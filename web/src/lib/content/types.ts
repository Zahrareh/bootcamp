/**
 * The shape of editorial content, independent of where it is stored.
 * A CMS adapter maps its own fields onto these types; pages never see CMS data.
 */

/** Rich text as a list of blocks, the shape most headless CMSs export (portable text, rich text JSON). */
export type Block =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "quote"; text: string }
  | { type: "callout"; text: string; link?: { href: string; label: string } };

export type Post = {
  slug: string;
  title: string;
  /** One or two sentences: the listing excerpt and the meta description. */
  description: string;
  /** ISO days, e.g. 2026-12-15. */
  publishedAt: string;
  updatedAt?: string;
  author: { name: string };
  tags: string[];
  /** Absolute URL or a path on this site. Without one, the site's share image is used. */
  cover?: { url: string; alt: string };
  body: Block[];
};

export type PostSummary = Omit<Post, "body"> & { readingMinutes: number };

export type Faq = { question: string; answer: string };

/** Everything a content source must provide. Swap the implementation, not the pages. */
export interface ContentSource {
  posts(): Promise<Post[]>;
  faqs(): Promise<Faq[]>;
}
