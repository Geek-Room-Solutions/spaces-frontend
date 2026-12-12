import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";

/** Where the template leaves room for the team name and the rank, in PDF points. */
export type CertificateLayout = {
  /** Left edge and baseline of the team name, and the widest it may run. */
  name: { x: number; y: number; maxWidth: number; size: number; minSize: number };
  /** Left edge and baseline of the rank inside its box. */
  rank: { x: number; y: number; size: number };
};

export type CertificateAssets = {
  template: ArrayBuffer;
  /** Font for the team name. */
  display: ArrayBuffer;
  /** Font for the rank. */
  mono: ArrayBuffer;
};

const WHITE = rgb(0.96, 0.96, 0.97);
const ORANGE = rgb(0.94, 0.29, 0.14);

/** The largest size (down to minSize) at which text fits maxWidth. */
function fit(font: PDFFont, text: string, size: number, minSize: number, maxWidth: number) {
  let s = size;
  while (s > minSize && font.widthOfTextAtSize(text, s) > maxWidth) s -= 1;
  return s;
}

/**
 * Writes a team name and rank onto a certificate template (a one-page PDF with blank spaces
 * for them) and returns the new PDF.
 */
export async function fillTeamCertificate(
  assets: CertificateAssets,
  layout: CertificateLayout,
  { team, rank }: { team: string; rank: number },
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(assets.template);
  pdf.registerFontkit(fontkit);
  const display = await pdf.embedFont(assets.display, { subset: false });
  const mono = await pdf.embedFont(assets.mono, { subset: false });
  const page = pdf.getPage(0);

  const n = layout.name;
  const size = fit(display, team, n.size, n.minSize, n.maxWidth);
  page.drawText(team, { x: n.x, y: n.y, size, font: display, color: WHITE });

  const r = layout.rank;
  page.drawText("#", { x: r.x, y: r.y, size: r.size, font: mono, color: ORANGE });
  page.drawText(String(rank), {
    x: r.x + mono.widthOfTextAtSize("#", r.size),
    y: r.y,
    size: r.size,
    font: mono,
    color: WHITE,
  });

  pdf.setTitle(`${team} · Infer-a-thon mentoring round certificate`);
  return pdf.save();
}
