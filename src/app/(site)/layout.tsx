import { DoomsdayBar } from "@/components/doomsday/doomsday-bar";
import { Footer } from "@/components/layout/footer";
import { SiteFrame } from "@/components/layout/site-frame";
import { Navbar } from "@/components/layout/navbar";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="bg-orange sr-only z-[60] rounded-full px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      {/* Static ambient light behind every page; gradients only, so it costs nothing to scroll. */}
      <div aria-hidden="true" className="ambient pointer-events-none fixed inset-0 -z-10" />
      <SiteFrame header={<Navbar />} footer={<Footer />}>
        <main id="main">{children}</main>
      </SiteFrame>
      <DoomsdayBar />
    </>
  );
}
