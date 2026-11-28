import type { Metadata } from "next";

import { BlogList } from "@/components/blog/blog-list";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getPosts } from "@/content/blog";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hackathon recaps and community stories",
  description:
    "Hackathon recaps, winners, community stories and platform updates from Geek Room: Code Cubicle, Code Kshetra, HackBLR and more.",
  path: "/blog",
  eyebrow: "Blog",
});

export default function BlogPage() {
  return (
    <>
      <section className="pt-36 pb-12 sm:pt-44">
        <Container>
          <SectionHeading
            as="h1"
            align="center"
            eyebrow="Newsroom"
            title="Notes from"
            highlight="the room."
            description="Hackathon recaps, community stories and platform updates from Geek Room."
          />
        </Container>
      </section>
      <section className="pb-24">
        <Container>
          <BlogList posts={getPosts()} />
        </Container>
      </section>
    </>
  );
}
