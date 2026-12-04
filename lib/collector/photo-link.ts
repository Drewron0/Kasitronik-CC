import { createHmac, timingSafeEqual } from "node:crypto";

const SIG_LENGTH = 24;

function signPhotoAccess(reportId: string, exp: number, secret: string): string {
  return createHmac("sha256", secret).update(`${reportId}:${exp}`).digest("hex").slice(0, SIG_LENGTH);
}

/** Builds a compact, time-limited app URL that redirects to a fresh Supabase signed photo URL. */
export function buildShortPhotoUrl(
  appUrl: string,
  reportId: string,
  secret: string,
  lifetimeSeconds = 7 * 24 * 60 * 60,
  nowMs = Date.now(),
): string {
  const exp = Math.floor(nowMs / 1000) + lifetimeSeconds;
  const sig = signPhotoAccess(reportId, exp, secret);
  return `${appUrl.replace(/\/+$/, "")}/api/reports/${reportId}/photo?exp=${exp}&sig=${sig}`;
}

/** Verifies the expiration timestamp and HMAC signature for a short photo link. */
export function verifyShortPhotoSignature(
  reportId: string,
  expParam: string | null,
  sigParam: string | null,
  secret: string,
  nowMs = Date.now(),
): boolean {
  if (!expParam || !sigParam || !/^\d+$/.test(expParam)) return false;
  const exp = Number(expParam);
  if (!Number.isSafeInteger(exp) || exp <= Math.floor(nowMs / 1000)) return false;
  const expected = signPhotoAccess(reportId, exp, secret);
  if (sigParam.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(sigParam), Buffer.from(expected));
}
