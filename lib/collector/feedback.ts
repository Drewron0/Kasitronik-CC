import { parsePriceIdr } from "./price.ts";
import type { CollectorFeedbackRow } from "./interfaces/collector-feedback-row.interface.ts";
import type { CollectorFeedbackStats } from "./interfaces/collector-feedback-stats.interface.ts";
import type { FeedbackOutcome } from "./interfaces/feedback-outcome.type.ts";
import type { FeedbackValidation } from "./interfaces/feedback-validation.type.ts";
import type { PriceReference } from "./interfaces/price-reference.interface.ts";

export const FEEDBACK_NO_REPLY_HOURS = 24;
export const FEEDBACK_WINDOW_DAYS = 30;
export const HIDE_MIN_OWNERS = 3;
export const LOW_RESPONSE_MIN = 2;
export const LOW_RESPONSE_RATE = 0.5;
export const PRICE_WINDOW_DAYS = 90;
export const PRICE_MIN_SAMPLES = 3;
export const REVIEW_MAX = 500;
export const PUBLIC_REVIEWS = 2;

export const feedbackOutcomes: Record<FeedbackOutcome, string> = {
  deal: "Deal / barang diambil",
  refused: "Dibalas, tetapi menolak",
  no_reply: "Tidak membalas",
  invalid_number: "Nomor tidak aktif / salah",
};

const isOutcome = (value: unknown): value is FeedbackOutcome => typeof value === "string" && Object.hasOwn(feedbackOutcomes, value);
const DAY_MS = 86_400_000;

export function validateFeedback(raw: unknown): FeedbackValidation {
  const input = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  if (!isOutcome(input.outcome)) return { ok: false, field: "outcome", error: "Pilih hasil kontak dengan pengepul." };
  const deal = input.outcome === "deal";
  const rating = deal ? input.rating : null;
  if (deal && !(typeof rating === "number" && Number.isInteger(rating) && rating >= 1 && rating <= 5))
    return { ok: false, field: "rating", error: "Beri nilai 1-5." };
  const review = typeof input.review === "string" ? input.review.trim() : "";
  if (review.length > REVIEW_MAX) return { ok: false, field: "review", error: `Ulasan maksimal ${REVIEW_MAX} karakter.` };
  const price = deal && typeof input.price === "string" ? parsePriceIdr(input.price) : null;
  if (price === "invalid") return { ok: false, field: "price", error: "Tulis harga dalam rupiah, misalnya 25.000." };
  return { ok: true, value: {
    outcome: input.outcome, rating: deal ? rating as number : null, review: review || null,
    priceIdr: price, complete: deal && input.complete === true,
  } };
}

export function canReportNoReply(firstClickAt: string, now: Date): boolean {
  return now.getTime() - new Date(firstClickAt).getTime() >= FEEDBACK_NO_REPLY_HOURS * 3_600_000;
}

/** Rating covers all deals; response rate and auto-hide only count feedback since the admin's last reset. */
export function summarizeFeedback(rows: CollectorFeedbackRow[], now: Date, resetAt: string | null): CollectorFeedbackStats {
  const resetMs = resetAt ? new Date(resetAt).getTime() : -Infinity;
  const deals = rows.filter(r => r.outcome === "deal" && r.rating !== null);
  const counted = rows.filter(r => new Date(r.updatedAt).getTime() >= resetMs);
  const replied = counted.filter(r => r.outcome === "deal" || r.outcome === "refused").length;
  const responseRate = counted.length ? replied / counted.length : null;

  const windowStart = Math.max(resetMs, now.getTime() - FEEDBACK_WINDOW_DAYS * DAY_MS);
  const recent = rows.filter(r => new Date(r.updatedAt).getTime() >= windowStart);
  const silentOwners = new Set(recent.filter(r => r.outcome === "no_reply" || r.outcome === "invalid_number").map(r => r.ownerId));
  const hidden = silentOwners.size >= HIDE_MIN_OWNERS && !recent.some(r => r.outcome === "deal");

  return {
    rating: deals.length ? Math.round(deals.reduce((sum, r) => sum + (r.rating as number), 0) / deals.length * 10) / 10 : null,
    reviewCount: deals.length,
    responseRate,
    feedbackCount: counted.length,
    lowResponse: counted.length >= LOW_RESPONSE_MIN && (responseRate as number) < LOW_RESPONSE_RATE,
    hidden,
    reviews: deals.filter(r => r.review).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, PUBLIC_REVIEWS).map(r => r.review as string),
  };
}

/** Keeps distance order, drops hidden collectors, and moves low responders after the rest. */
export function orderRecommendations<T extends { id: string }>(
  cards: T[], stats: Map<string, Pick<CollectorFeedbackStats, "lowResponse" | "hidden">>,
): T[] {
  const visible = cards.filter(card => !stats.get(card.id)?.hidden);
  return [...visible.filter(c => !stats.get(c.id)?.lowResponse), ...visible.filter(c => stats.get(c.id)?.lowResponse)];
}

/** Median and middle half of deal prices; null until there are enough deals to mean anything. */
export function priceReference(prices: number[]): PriceReference | null {
  if (prices.length < PRICE_MIN_SAMPLES) return null;
  const sorted = [...prices].sort((a, b) => a - b);
  const rank = (p: number) => sorted[Math.ceil(p * sorted.length) - 1];
  const mid = sorted.length / 2;
  const median = sorted.length % 2 ? sorted[Math.floor(mid)] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  return { median, low: rank(0.25), high: rank(0.75), count: sorted.length };
}
