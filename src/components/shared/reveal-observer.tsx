"use client";

import { useEffect } from "react";

const SELECTOR = ".reveal:not([data-shown])";

/**
 * Fades `.reveal` blocks in once, the first time they scroll into view. Blocks above the fold
 * or already scrolled past show straight away, and nothing is ever left half-faded. Without
 * JavaScript the head script never adds `.js`, so everything is simply visible.
 */
export function RevealObserver() {
  useEffect(() => {
    const show = (el: Element) => el.setAttribute("data-shown", "");

    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(SELECTOR).forEach(show);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );

    const watch = (root: ParentNode) =>
      root.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));
    watch(document);

    // Client navigations and filtered lists add new blocks later.
    const mo = new MutationObserver((records) => {
      for (const record of records)
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches(SELECTOR)) io.observe(node);
          watch(node);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // A fast jump (End key, anchor link) can carry a block past the viewport between two frames
    // without it ever intersecting; show anything that has already reached the screen.
    let frame = 0;
    const sweep = () => {
      frame = 0;
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight) {
          show(el);
          io.unobserve(el);
        }
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sweep);
    };
    addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
