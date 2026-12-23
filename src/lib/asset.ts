/**
 * Static files (images, video) live in S3 behind CloudFront, not in this repo's public/ folder:
 * s3://gr-spaces-prod-121224262377-assets/site/spaces/… mirrors the old public/ paths.
 * asset("/images/x.png") gives the CloudFront URL; absolute URLs pass through unchanged.
 */
export const ASSET_BASE = (
  process.env.NEXT_PUBLIC_ASSET_URL ?? "https://d4808twzxm8g1.cloudfront.net/site/spaces"
).replace(/\/$/, "");

export const asset = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${ASSET_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
