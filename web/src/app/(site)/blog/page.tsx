import type { Metadata } from "next";
import { PostCard } from "@/components/post";
import { Notice } from "@/components/states";
import { brand } from "@/config/brand";
import { getPosts } from "@/lib/content";
import { absoluteUrl, jsonLd, pageMetadata } from "@/lib/seo";

const description = "راهنمای اجاره و اجاره دادن لباس مجلسی: انتخاب لباس، ودیعه، خشکشویی و نگهداری.";

export const metadata: Metadata = pageMetadata({ title: "مجله", description, path: "/blog" });

export default async function Blog() {
  const posts = await getPosts();
  return (
    <div className="stack-large">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "Blog", name: `مجله‌ی ${brand.name}`, description,
        url: absoluteUrl("/blog"), inLanguage: "fa-IR",
        blogPost: posts.map((post) => ({
          "@type": "BlogPosting", headline: post.title, url: absoluteUrl(`/blog/${post.slug}`), datePublished: post.publishedAt,
        })),
      }) }} />
      <header className="page-head">
        <p className="eyebrow">مجله</p>
        <h1>راهنمای لباس مجلسی، برای همان یک شب</h1>
        <p className="lead">{description}</p>
      </header>
      {posts.length > 0
        ? <div className="posts">{posts.map((post) => <PostCard key={post.slug} post={post} />)}</div>
        : <Notice title="هنوز نوشته‌ای منتشر نشده است">به‌زودی برمی‌گردیم.</Notice>}
    </div>
  );
}
