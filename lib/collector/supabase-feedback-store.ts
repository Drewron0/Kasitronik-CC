import type { SupabaseClient } from "@supabase/supabase-js";
import { PRICE_WINDOW_DAYS, summarizeFeedback } from "./feedback.ts";
import type { CollectorFeedbackRow } from "./interfaces/collector-feedback-row.interface.ts";
import type { FeedbackStore } from "./interfaces/feedback-store.interface.ts";
import type { HiddenCollector } from "./interfaces/hidden-collector.interface.ts";

const FEEDBACK_COLUMNS = "collector_id,owner_id,outcome,rating,review,price_idr,updated_at";

function check<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data;
}

const toRow = (r: Record<string, unknown>): CollectorFeedbackRow => ({
  collectorId: r.collector_id as string, ownerId: r.owner_id as string, outcome: r.outcome as CollectorFeedbackRow["outcome"],
  rating: r.rating as number | null, review: r.review as string | null,
  priceIdr: r.price_idr === null ? null : Number(r.price_idr), updatedAt: r.updated_at as string,
});

/** Service-role access; ownership is checked by the caller (lib/collector/services/feedback.ts). */
export function createSupabaseFeedbackStore(db: SupabaseClient): FeedbackStore {
  return {
    async getOwnedSubmission(id, ownerId) {
      return check(await db.from("item_submissions").select("id,status").eq("id", id).eq("owner_id", ownerId).maybeSingle());
    },
    async firstClickAt(submissionId, collectorId) {
      const row = check(await db.from("whatsapp_clicks").select("created_at").eq("submission_id", submissionId)
        .eq("collector_id", collectorId).order("created_at").limit(1).maybeSingle());
      return row?.created_at ?? null;
    },
    async upsertFeedback(entry) {
      check(await db.from("collector_feedback").upsert({
        submission_id: entry.submissionId, collector_id: entry.collectorId, owner_id: entry.ownerId,
        outcome: entry.outcome, rating: entry.rating, review: entry.review, price_idr: entry.priceIdr, updated_at: entry.updatedAt,
      }, { onConflict: "submission_id,collector_id" }));
    },
    async completeSubmission(id) {
      const row = check(await db.from("item_submissions").update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", id).in("status", ["pending", "accepted", "picked_up"]).select("id").maybeSingle());
      return Boolean(row);
    },
  };
}

/** All feedback for the given collectors, grouped by collector. */
export async function loadFeedbackByCollector(db: SupabaseClient, collectorIds: string[]) {
  const map = new Map<string, CollectorFeedbackRow[]>();
  if (!collectorIds.length) return map;
  const rows = check(await db.from("collector_feedback").select(FEEDBACK_COLUMNS).in("collector_id", collectorIds)) ?? [];
  for (const raw of rows) {
    const row = toRow(raw);
    map.set(row.collectorId, [...(map.get(row.collectorId) ?? []), row]);
  }
  return map;
}

/** First WhatsApp click and the owner's own feedback per collector, for one report. */
export async function loadReportContacts(db: SupabaseClient, submissionId: string) {
  const [clicks, own] = await Promise.all([
    db.from("whatsapp_clicks").select("collector_id,created_at").eq("submission_id", submissionId).order("created_at"),
    db.from("collector_feedback").select(FEEDBACK_COLUMNS).eq("submission_id", submissionId),
  ]);
  const firstClick = new Map<string, string>();
  for (const c of check(clicks) ?? []) if (!firstClick.has(c.collector_id)) firstClick.set(c.collector_id, c.created_at);
  const feedback = new Map((check(own) ?? []).map(raw => [raw.collector_id as string, toRow(raw)]));
  return { firstClick, feedback };
}

/** Deal prices for the same category and condition in the recent window. */
export async function loadDealPrices(db: SupabaseClient, category: string, condition: string, now: Date) {
  const since = new Date(now.getTime() - PRICE_WINDOW_DAYS * 86_400_000).toISOString();
  const rows = check(await db.from("collector_feedback").select("price_idr,item_submissions!inner(category,condition)")
    .eq("outcome", "deal").not("price_idr", "is", null).gte("updated_at", since)
    .eq("item_submissions.category", category).eq("item_submissions.condition", condition)) ?? [];
  return rows.map(r => Number(r.price_idr));
}

/** Reset timestamps for auto-hide, per collector. */
export async function loadFeedbackResets(db: SupabaseClient, collectorIds: string[]) {
  if (!collectorIds.length) return new Map<string, string | null>();
  const rows = check(await db.from("collectors").select("id,feedback_reset_at").in("id", collectorIds)) ?? [];
  return new Map(rows.map(r => [r.id as string, r.feedback_reset_at as string | null]));
}

/** Active collectors that the auto-hide rule currently removes from recommendations. */
export async function listHiddenCollectors(db: SupabaseClient, now: Date): Promise<HiddenCollector[]> {
  const collectors = check(await db.from("collectors").select("id,name,phone,feedback_reset_at").eq("active", true)) ?? [];
  const byCollector = await loadFeedbackByCollector(db, collectors.map(c => c.id as string));
  return collectors.flatMap(c => {
    const stats = summarizeFeedback(byCollector.get(c.id) ?? [], now, c.feedback_reset_at);
    return stats.hidden ? [{ id: c.id as string, name: c.name as string, phone: c.phone as string, responseRate: stats.responseRate }] : [];
  });
}
