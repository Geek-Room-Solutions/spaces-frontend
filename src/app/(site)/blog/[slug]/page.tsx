import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatPostDate, PostCard } from "@/components/blog/post-card";
import { JsonLd } from "@/components/shared/json-ld";
import { RichText } from "@/components/shared/rich-text";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";
import { getPost, getPosts, posts, type BlogBlock } from "@/content/blog";
import { getPublishedProgram } from "@/lib/api/programs";
import { absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

type Params = { slug: string };

// Linked published programs are loaded at request time, never by the image builder.
export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    image: post.cover,
    type: "article",
    publishedTime: post.date,
  });
}

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 className="text-paper !mt-12 text-2xl font-semibold tracking-[-0.03em] sm:text-[1.75rem]">
          {block.text}
        </h2>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <figure className="!my-10">
          <blockquote className="text-paper text-2xl leading-snug font-medium tracking-[-0.025em] text-balance sm:text-[1.75rem]">
            &ldquo;{block.text}&rdquo;
          </blockquote>
          {block.cite ? (
            <figcaption className="text-subtle mt-3 text-sm">— {block.cite}</figcaption>
          ) : null}
        </figure>
      );
    default:
      return (
        <p>
          <RichText text={block.text} />
        </p>
      );
  }
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const program = post.program ? await getPublishedProgram(post.program) : undefined;
  const related = getPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    image: absoluteUrl(post.cover),
    url: absoluteUrl(`/blog/${post.slug}`),
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    author: { "@type": "Organization", name: siteConfig.organization, url: siteConfig.mainSite },
    publisher: {
      "@type": "Organization",
      name: siteConfig.organization,
      logo: { "@type": "ImageObject", url: absoluteUrl("/apple-icon.png") },
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <article className="pt-32 pb-16 sm:pt-40">
        <Container className="max-w-[760px]">
          <Link
            href="/blog"
            className="text-muted hover:text-paper inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="size-4" /> Newsroom
          </Link>
          <p className="text-subtle mt-8 text-sm font-medium">
            <span className="text-orange">{post.category}</span>
            <span className="mx-1.5">·</span>
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
            <span className="mx-1.5">·</span>
            {post.readMinutes} min read
          </p>
          <h1 className="text-paper mt-4 text-[2.4rem] leading-[1.05] font-semibold tracking-[-0.045em] text-balance sm:text-[3.5rem]">
            {post.title}
          </h1>
          <p className="text-muted mt-6 text-xl leading-relaxed tracking-[-0.01em] text-pretty">
            {post.excerpt}
          </p>
          <p className="text-subtle mt-6 text-sm">By {post.author}</p>
        </Container>

        <Container className="mt-12 max-w-[1080px]">
          <div className="bg-ink-3 relative aspect-[16/9] overflow-hidden rounded-[32px] sm:aspect-[16/8]">
            <Image
              src={post.cover}
              alt=""
              fill
              priority
              sizes="(min-width: 1080px) 1040px, 100vw"
              className="object-cover"
            />
          </div>
        </Container>

        <Container className="mt-14 max-w-[680px]">
          <div className="prose-gr !text-[17px] !leading-[1.8] [&>*+*]:!mt-6">
            {post.body.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>

          {program ? (
            <div className="surface mt-14 flex flex-col items-start justify-between gap-5 rounded-[28px] p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <p className="text-subtle text-[13px] font-medium">From the program</p>
                <p className="text-paper mt-1 text-lg font-semibold tracking-tight">
                  {program.title}
                </p>
              </div>
              <ButtonLink href={`/hackathons/${program.slug}`}>
                View program <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
          ) : null}
        </Container>
      </article>

      {related.length ? (
        <section className="pt-8 pb-24">
          <Container>
            <div className="flex items-end justify-between gap-6">
              <h2 className="text-paper text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Keep <span className="text-gradient">reading.</span>
              </h2>
              <ButtonLink href="/blog" variant="link" className="hidden sm:inline-flex">
                All stories <ArrowRight className="size-4" />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.slug} className="reveal">
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}
    </>
  );
}
