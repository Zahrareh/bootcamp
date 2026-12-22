import type { ContentSource } from "../types.ts";
import { faqs } from "./faqs.ts";
import { posts } from "./posts.ts";

/** Content kept in the repository. A CMS source implements the same two methods. */
export const localSource: ContentSource = {
  posts: async () => posts,
  faqs: async () => faqs(),
};
