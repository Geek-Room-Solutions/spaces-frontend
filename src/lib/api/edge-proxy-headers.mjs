/**
 * Only the web server sets the credentials and visitor address the API can trust.
 * @param {Headers} incoming
 * @param {string} [edgeKey]
 */
export function edgeProxyHeaders(incoming, edgeKey) {
  const headers = new Headers(incoming);
  headers.delete("x-gr-edge-key");
  headers.delete("x-gr-client-ip");
  if (edgeKey) headers.set("x-gr-edge-key", edgeKey);
  const ip =
    incoming.get("x-real-ip")?.trim() || incoming.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) headers.set("x-gr-client-ip", ip);
  return headers;
}
