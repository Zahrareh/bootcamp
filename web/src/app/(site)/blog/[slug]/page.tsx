import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostBody, PostCard, PostMeta } from "@/components/post";
import { brand } from "@/config/brand";
import { getPost, getPosts, getPostSlugs } from "@/lib/content";
import { absoluteUrl, jsonLd, pageMetadata, SITE_IMAGE } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/** Every post is prerendered at build time; an unknown slug is a 404, not a render on demand. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getPostSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title, description: post.description, path: `/blog/${post.slug}`, type: "article",
    published: post.publishedAt, modified: post.updatedAt, authors: [post.author.name],
    images: post.cover && [post.cover],
  });
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const others = (await getPosts()).filter((item) => item.slug !== post.slug).slice(0, 2);
  const url = absoluteUrl(`/blog/${post.slug}`);
  return (
    <article className="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([
        {
          "@context": "https://schema.org", "@type": "Article",
          headline: post.title, description: post.description, inLanguage: "fa-IR",
          datePublished: post.publishedAt, dateModified: post.updatedAt ?? post.publishedAt,
          author: { "@type": "Organization", name: post.author.name },
          publisher: { "@type": "Organization", name: brand.name, url: absoluteUrl("/") },
          image: absoluteUrl(post.cover?.url ?? SITE_IMAGE),
          mainEntityOfPage: { "@type": "WebPage", "@id": url }, keywords: post.tags.join("، "),
        },
        {
          "@context": "https://schema.org", "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: brand.name, item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "مجله", item: absoluteUrl("/blog") },
            { "@type": "ListItem", position: 3, name: post.title, item: url },
          ],
        },
      ]) }} />
      <div className="stack-large">
        <header className="page-head narrow">
          <Link className="back-link" href="/blog">مجله</Link>
          <div className="row">{post.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}</div>
          <h1>{post.title}</h1>
          <p className="lead">{post.description}</p>
          <PostMeta post={post} />
        </header>
        {post.cover && <img className="cover" src={post.cover.url} alt={post.cover.alt} />}
        <PostBody blocks={post.body} />
      </div>
      <section className="cta-band">
        <div className="stack-small">
          <h2>لباس مراسم بعدی‌تان را پیدا کنید</h2>
          <p>سایز و روز مراسم را بزنید و فقط لباس‌های آزاد را ببینید.</p>
        </div>
        <Link className="button light" href="/#garments">دیدن لباس‌ها</Link>
      </section>
      {others.length > 0 && (
        <section className="section" aria-labelledby="more-title">
          <h2 id="more-title">نوشته‌های دیگر</h2>
          <div className="posts">{others.map((item) => <PostCard key={item.slug} post={item} />)}</div>
        </section>
      )}
    </article>
  );
}
