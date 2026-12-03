/** Visitor IP as set by the reverse proxy; the last forwarded hop is the one the proxy added, so clients cannot forge it. */
export function clientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",").map(part => part.trim()).filter(Boolean);
  return forwarded?.at(-1) ?? "unknown";
}
