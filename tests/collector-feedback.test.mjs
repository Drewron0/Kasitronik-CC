import { test } from "node:test";
import assert from "node:assert/strict";
import { canReportNoReply, orderRecommendations, priceReference, summarizeFeedback, validateFeedback } from "../lib/collector/feedback.ts";
import { submitFeedback } from "../lib/collector/services/feedback.ts";

const NOW = new Date("2026-12-03T10:00:00.000Z");
const daysAgo = days => new Date(NOW.getTime() - days * 86_400_000).toISOString();
const row = (outcome, ownerId, extra = {}) => ({ collectorId: "A", ownerId, outcome, rating: outcome === "deal" ? 5 : null,
  review: null, priceIdr: null, updatedAt: daysAgo(1), ...extra });

test("feedback input: rating required only for deal, price only for deal, review capped", () => {
  assert.deepEqual(validateFeedback({ outcome: "deal", rating: 4, review: "  Cepat  ", price: "Rp 25.000", complete: true }),
    { ok: true, value: { outcome: "deal", rating: 4, review: "Cepat", priceIdr: 25000, complete: true } });
  assert.deepEqual(validateFeedback({ outcome: "deal", rating: 4, review: "", price: "" }),
    { ok: true, value: { outcome: "deal", rating: 4, review: null, priceIdr: null, complete: false } });
  assert.equal(validateFeedback({ outcome: "deal", rating: null }).field, "rating");
  assert.equal(validateFeedback({ outcome: "deal", rating: 6 }).field, "rating");
  assert.equal(validateFeedback({ outcome: "deal", rating: 3, price: "abc" }).field, "price");
  assert.equal(validateFeedback({ outcome: "deal", rating: 3, review: "x".repeat(501) }).field, "review");
  assert.equal(validateFeedback({ outcome: "ghosted" }).field, "outcome");
  assert.equal(validateFeedback(null).field, "outcome");
  // Non-deal outcomes drop rating, price and completion even when sent.
  assert.deepEqual(validateFeedback({ outcome: "no_reply", rating: 1, price: "1000", complete: true, review: "Tidak dibalas" }),
    { ok: true, value: { outcome: "no_reply", rating: null, review: "Tidak dibalas", priceIdr: null, complete: false } });
});

test("no reply can be reported only 24 hours after the first WhatsApp click", () => {
  assert.equal(canReportNoReply(new Date(NOW.getTime() - 23 * 3_600_000).toISOString(), NOW), false);
  assert.equal(canReportNoReply(new Date(NOW.getTime() - 24 * 3_600_000).toISOString(), NOW), true);
});

test("stats: rating from deals, response rate, public reviews newest first", () => {
  const stats = summarizeFeedback([
    row("deal", "o1", { rating: 4, review: "Ramah", updatedAt: daysAgo(3) }),
    row("deal", "o2", { rating: 5, review: "Cepat jemput", updatedAt: daysAgo(1) }),
    row("deal", "o3", { rating: 3, review: "Oke", updatedAt: daysAgo(5) }),
    row("refused", "o4"), row("no_reply", "o5"),
  ], NOW, null);
  assert.equal(stats.rating, 4);
  assert.equal(stats.reviewCount, 3);
  assert.equal(stats.responseRate, 0.8);
  assert.equal(stats.lowResponse, false);
  assert.equal(stats.hidden, false);
  assert.deepEqual(stats.reviews, ["Cepat jemput", "Ramah"]);
  assert.deepEqual(summarizeFeedback([], NOW, null), { rating: null, reviewCount: 0, responseRate: null, feedbackCount: 0, lowResponse: false, hidden: false, reviews: [] });
});

test("auto-hide needs three distinct owners in 30 days, no deal, and respects admin reset", () => {
  const negatives = [row("no_reply", "o1"), row("invalid_number", "o2"), row("no_reply", "o3")];
  assert.equal(summarizeFeedback(negatives, NOW, null).hidden, true);
  // One owner repeating across reports counts once.
  assert.equal(summarizeFeedback([row("no_reply", "o1"), row("no_reply", "o1"), row("no_reply", "o2")], NOW, null).hidden, false);
  // A deal in the window keeps the collector visible.
  assert.equal(summarizeFeedback([...negatives, row("deal", "o4")], NOW, null).hidden, false);
  // Older than 30 days does not count.
  assert.equal(summarizeFeedback([...negatives.slice(0, 2), row("no_reply", "o3", { updatedAt: daysAgo(31) })], NOW, null).hidden, false);
  // Admin reset clears earlier reports for hiding and response rate.
  const reset = summarizeFeedback(negatives, NOW, daysAgo(0.5));
  assert.equal(reset.hidden, false);
  assert.equal(reset.lowResponse, false);
  assert.equal(reset.responseRate, null);
});

test("low responders sink below others, hidden collectors are removed, distance order kept", () => {
  const cards = [{ id: "near", distanceKm: 1 }, { id: "mid", distanceKm: 2 }, { id: "far", distanceKm: 3 }, { id: "gone", distanceKm: 0.5 }];
  const stats = new Map([
    ["near", { lowResponse: true, hidden: false }],
    ["gone", { lowResponse: false, hidden: true }],
  ]);
  assert.deepEqual(orderRecommendations(cards, stats).map(c => c.id), ["mid", "far", "near"]);
  assert.deepEqual(orderRecommendations(cards, new Map()).map(c => c.id), ["near", "mid", "far", "gone"]);
});

test("price reference needs three deals and reports median with middle range", () => {
  assert.equal(priceReference([10000, 20000]), null);
  assert.deepEqual(priceReference([30000, 10000, 20000]), { median: 20000, low: 10000, high: 30000, count: 3 });
  assert.deepEqual(priceReference([0, 10000, 20000, 30000, 1000000]), { median: 20000, low: 10000, high: 30000, count: 5 });
});

function feedbackStore({ owner = "owner-1", clickedAt = daysAgo(2), status = "pending" } = {}) {
  const saved = [], completed = [];
  return { saved, completed, store: {
    async getOwnedSubmission(id, ownerId) { return id === "sub-1" && ownerId === owner ? { id, status } : null; },
    async firstClickAt(id, collectorId) { return collectorId === "A" ? clickedAt : null; },
    async upsertFeedback(entry) { saved.push(entry); },
    async completeSubmission(id) { completed.push(id); return true; },
  } };
}

test("feedback service checks ownership, contact, timing, then saves and completes", async () => {
  const deal = { outcome: "deal", rating: 5, review: null, priceIdr: 15000, complete: true };
  assert.deepEqual(await submitFeedback(feedbackStore().store, NOW, "owner-2", "sub-1", "A", deal), { kind: "not_found" });
  assert.deepEqual(await submitFeedback(feedbackStore().store, NOW, "owner-1", "sub-1", "B", deal), { kind: "not_contacted" });
  const early = feedbackStore({ clickedAt: daysAgo(0.5) });
  assert.deepEqual(await submitFeedback(early.store, NOW, "owner-1", "sub-1", "A", { ...deal, outcome: "no_reply", rating: null, priceIdr: null, complete: false }), { kind: "too_early" });
  assert.equal(early.saved.length, 0);
  const ok = feedbackStore();
  assert.deepEqual(await submitFeedback(ok.store, NOW, "owner-1", "sub-1", "A", deal), { kind: "saved", completed: true });
  assert.deepEqual(ok.saved[0], { submissionId: "sub-1", collectorId: "A", ownerId: "owner-1", outcome: "deal", rating: 5, review: null, priceIdr: 15000, updatedAt: NOW.toISOString() });
  assert.deepEqual(ok.completed, ["sub-1"]);
  // Cancelled reports keep their status; feedback is still saved.
  const cancelled = feedbackStore({ status: "cancelled" });
  assert.deepEqual(await submitFeedback(cancelled.store, NOW, "owner-1", "sub-1", "A", deal), { kind: "saved", completed: false });
  assert.equal(cancelled.completed.length, 0);
});
