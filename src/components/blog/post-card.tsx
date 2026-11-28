import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { BlogPost } from "@/content/blog";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatPostDate(date: string) {
  return dateFmt.format(new Date(`${date}T00:00:00+05:30`));
}

function Meta({ post }: { post: BlogPost }) {
  return (
    <p className="text-subtle text-[13px] font-medium">
      <span className="text-orange">{post.category}</span>
      <span className="mx-1.5">·</span>
      <time dateTime={post.date}>{formatPostDate(post.date)}</time>
    </p>
  );
}

/** Newsroom-style post entry: a wide lead story, or a grid card. */
export function PostCard({
  post,
  variant = "card",
  priority,
}: {
  post: BlogPost;
  /** "row" is kept as an alias of "card" for older callers. */
  variant?: "lead" | "card" | "row";
  priority?: boolean;
}) {
  if (variant === "lead") {
    return (
      <article className="group surface relative grid grid-cols-1 overflow-hidden rounded-[32px] lg:grid-cols-[1.35fr_1fr]">
        <div className="bg-ink-3 relative aspect-[16/10] overflow-hidden">
          <Image
            src={post.cover}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 720px, 100vw"
            className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
          />
        </div>
        <div className="flex flex-col p-7 sm:p-10">
          <Meta post={post} />
          <h2 className="text-paper mt-4 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-4xl">
            <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
              {post.title}
            </Link>
          </h2>
          <p className="text-muted mt-4 text-[17px] leading-relaxed">{post.excerpt}</p>
          <div className="mt-auto flex items-center justify-between pt-8">
            <span className="text-subtle text-sm">{post.readMinutes} min read</span>
            <span className="bg-ink-3 text-paper group-hover:bg-orange grid size-10 place-items-center rounded-full transition-colors duration-300 group-hover:text-white">
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group surface relative flex h-full flex-col overflow-hidden rounded-[28px] transition-[transform,box-shadow] duration-500 ease-[var(--ease-spring)] hover:-translate-y-1 hover:shadow-[var(--glass-shadow)]">
      <div className="bg-ink-3 relative aspect-[16/10] overflow-hidden">
        <Image
          src={post.cover}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <Meta post={post} />
        <h3 className="text-paper mt-2 line-clamp-3 text-[19px] leading-snug font-semibold tracking-[-0.02em]">
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="text-muted mt-2 line-clamp-2 text-sm leading-relaxed">{post.excerpt}</p>
        <p className="text-subtle mt-auto pt-5 text-[13px]">{post.readMinutes} min read</p>
      </div>
    </article>
  );
}
