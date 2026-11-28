"use client";

import { useState } from "react";

import { BLOG_CATEGORIES, type BlogCategory, type BlogPost } from "@/content/blog";
import { cn } from "@/lib/utils";

import { PostCard } from "./post-card";

export function BlogList({ posts }: { posts: BlogPost[] }) {
  const [category, setCategory] = useState<BlogCategory | "All">("All");
  const shown = category === "All" ? posts : posts.filter((p) => p.category === category);
  const [lead, ...rest] = shown;

  return (
    <>
      {/* Segmented control */}
      <div className="flex justify-center">
        <div
          role="group"
          aria-label="Filter by category"
          className="bg-ink-3 flex max-w-full [scrollbar-width:none] gap-1 overflow-x-auto rounded-full p-1"
        >
          {(["All", ...BLOG_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-300",
                category === c
                  ? "bg-ink-2 text-paper shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                  : "text-muted hover:text-paper",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {lead ? (
        <div key={`${category}-lead`} className="animate-fade-up mt-12">
          <PostCard post={lead} variant="lead" />
        </div>
      ) : (
        <p className="text-muted mt-16 text-center">No posts in this category yet.</p>
      )}

      {rest.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <li key={post.slug} className="reveal">
              <PostCard post={post} />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
