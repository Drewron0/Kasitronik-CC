import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReminderCandidate } from "./interfaces/reminder-candidate.interface.ts";
import type { ReminderStore } from "./interfaces/reminder-store.interface.ts";

const CLICK_SCAN_LIMIT = 1000;

function check<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data;
}

/** Service-role access to clicks, feedback and owner emails for the reminder job. */
export function createSupabaseReminderStore(db: SupabaseClient): ReminderStore {
  return {
    async listReminderCandidates(window, limit) {
      const clicks = check(await db.from("whatsapp_clicks").select("submission_id,collector_id")
        .gte("created_at", window.from).lte("created_at", window.to).order("created_at").limit(CLICK_SCAN_LIMIT)) ?? [];
      const submissionIds = [...new Set(clicks.map(c => c.submission_id as string))];
      if (!submissionIds.length) return [];
      const [submissions, feedback, collectors] = await Promise.all([
        db.from("item_submissions").select("id,owner_id,item_name").in("id", submissionIds)
          .is("feedback_reminded_at", null).neq("status", "cancelled"),
        db.from("collector_feedback").select("submission_id,collector_id").in("submission_id", submissionIds),
        db.from("collectors").select("id,name").in("id", [...new Set(clicks.map(c => c.collector_id as string))]),
      ]);
      const answered = new Set((check(feedback) ?? []).map(f => `${f.submission_id}:${f.collector_id}`));
      const names = new Map((check(collectors) ?? []).map(c => [c.id as string, c.name as string]));
      const candidates: ReminderCandidate[] = [];
      for (const s of check(submissions) ?? []) {
        const pending = [...new Set(clicks.filter(c => c.submission_id === s.id && !answered.has(`${s.id}:${c.collector_id}`))
          .map(c => names.get(c.collector_id)).filter((name): name is string => Boolean(name)))];
        if (pending.length) candidates.push({ submissionId: s.id, ownerId: s.owner_id, itemName: s.item_name, collectorNames: pending });
        if (candidates.length >= limit) break;
      }
      return candidates;
    },
    async claimReminder(submissionId, at) {
      const row = check(await db.from("item_submissions").update({ feedback_reminded_at: at })
        .eq("id", submissionId).is("feedback_reminded_at", null).select("id").maybeSingle());
      return Boolean(row);
    },
    async releaseReminder(submissionId) {
      check(await db.from("item_submissions").update({ feedback_reminded_at: null }).eq("id", submissionId));
    },
    async ownerEmail(ownerId) {
      const { data, error } = await db.auth.admin.getUserById(ownerId);
      if (error) throw error;
      return data.user?.email ?? null;
    },
  };
}
