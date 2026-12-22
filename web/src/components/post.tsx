import Link from "next/link";
import type { Block, PostSummary } from "@/lib/content";
import { dateLabel } from "@/lib/dates";
import { toPersianDigits } from "@/lib/format";

export function PostMeta({ post }: { post: Pick<PostSummary, "publishedAt" | "readingMinutes" | "author"> }) {
  return (
    <p className="post-meta">
      <time dateTime={post.publishedAt}>{dateLabel(post.publishedAt)}</time>
      <span aria-hidden>·</span>
      <span>{toPersianDigits(post.readingMinutes)} دقیقه مطالعه</span>
      <span aria-hidden>·</span>
      <span>{post.author.name}</span>
    </p>
  );
}

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link className="post-card" href={`/blog/${post.slug}`}>
      <div className="row">{post.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}</div>
      <h2>{post.title}</h2>
      <p className="muted">{post.description}</p>
      <PostMeta post={post} />
    </Link>
  );
}

/** Renders content blocks. A new block type from a CMS is added here and in content/types.ts. */
export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": return <h2 key={index}>{block.text}</h2>;
          case "paragraph": return <p key={index}>{block.text}</p>;
          case "quote": return <blockquote key={index}><p>{block.text}</p></blockquote>;
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return <List key={index}>{block.items.map((item) => <li key={item}>{item}</li>)}</List>;
          }
          case "callout": return (
            <p key={index} className="callout">
              {block.text}{block.link && <> <Link href={block.link.href}>{block.link.label}</Link></>}
            </p>
          );
        }
      })}
    </div>
  );
}
