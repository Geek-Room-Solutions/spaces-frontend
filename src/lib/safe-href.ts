/** True for absolute http(s) URLs; `z.url()` alone also accepts `javascript:` and `data:`. */
export function isWebUrl(value: string) {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * An organizer-supplied link that is safe to render as an `href`, or undefined.
 * Inputs are validated on save; this also covers rows written before that check existed.
 */
export function safeHref(value: string | null | undefined) {
  return value && isWebUrl(value) ? value : undefined;
}
