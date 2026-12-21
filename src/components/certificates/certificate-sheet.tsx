import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";
import { formatLongRange } from "@/lib/dates";
import type { Certificate } from "@/lib/api/certificates";

/** The printable certificate: A4 landscape, paper on ink-free background so it prints clean. */
export function CertificateSheet({ c }: { c: Certificate }) {
  const achievement = c.wins.length > 0;
  const verifyUrl = `${siteConfig.url.replace(/^https?:\/\//, "")}/certificates/${c.id}`;
  return (
    <article className="certificate bg-paper text-ink relative mx-auto flex aspect-[297/210] w-full max-w-[1100px] flex-col overflow-hidden rounded-[8px] p-[5%] shadow-2xl print:max-w-none print:rounded-none print:shadow-none">
      {/* Hairline frame and orange corner marks */}
      <div className="border-ink/15 pointer-events-none absolute inset-[2.5%] border" />
      <div className="bg-orange absolute top-0 left-0 h-[1.2%] w-[22%]" />
      <div className="bg-orange absolute right-0 bottom-0 h-[1.2%] w-[22%]" />

      <header className="relative flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="h-[clamp(20px,3.2vw,36px)]" />
          <span className="font-display text-[clamp(11px,1.4vw,16px)] font-extrabold tracking-tight uppercase">
            Geek Room
          </span>
        </div>
        <span className="font-mono text-[clamp(8px,1vw,11px)] tracking-[0.2em] uppercase opacity-60">
          No. {c.id.replace(/-/g, "").slice(0, 10).toUpperCase()}
        </span>
      </header>

      <div className="relative flex flex-1 flex-col justify-center">
        <p className="text-orange font-mono text-[clamp(9px,1.2vw,13px)] tracking-[0.3em] uppercase">
          Certificate of {achievement ? "achievement" : "participation"}
        </p>
        <p className="mt-[2%] text-[clamp(10px,1.3vw,15px)] opacity-70">This certifies that</p>
        <h1 className="font-display mt-[1%] text-[clamp(28px,6.4vw,76px)] leading-[0.95] font-extrabold tracking-tight uppercase [font-stretch:112%]">
          {c.name}
        </h1>
        <p className="mt-[3%] max-w-[80%] text-[clamp(11px,1.6vw,19px)] leading-snug">
          {achievement ? (
            <>
              won <strong>{c.wins.join(" & ")}</strong> at{" "}
            </>
          ) : (
            "took part in "
          )}
          <strong>{c.hackathon.title}</strong>, organised by {c.hackathon.organizer},{" "}
          {formatLongRange(c.hackathon.startDate.toISOString(), c.hackathon.endDate.toISOString())}
          {c.hackathon.mode === "online"
            ? ", online."
            : c.hackathon.venue
              ? `, ${c.hackathon.venue}.`
              : "."}
        </p>
      </div>

      <footer className="relative flex items-end justify-between gap-6">
        <div>
          {c.settings.signatory ? (
            <>
              <p className="font-display text-[clamp(13px,1.8vw,22px)] font-extrabold uppercase">
                {c.settings.signatory}
              </p>
              <div className="bg-ink/40 my-[6px] h-px w-[clamp(120px,18vw,220px)]" />
              <p className="text-[clamp(9px,1.1vw,12px)] opacity-70">
                {c.settings.signatoryTitle ?? c.hackathon.organizer}
              </p>
            </>
          ) : (
            <p className="text-[clamp(9px,1.1vw,12px)] opacity-70">{c.hackathon.organizer}</p>
          )}
        </div>
        <div className="flex items-end gap-3">
          <p className="text-right font-mono text-[clamp(7px,0.9vw,10px)] leading-relaxed opacity-60">
            Verify this certificate at
            <br />
            {verifyUrl}
          </p>
          {c.issued ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/v1/certificates/${encodeURIComponent(c.id)}/qr`}
              alt="QR code to verify this certificate"
              className="size-[clamp(44px,6vw,72px)] shrink-0"
            />
          ) : null}
        </div>
      </footer>
    </article>
  );
}
