import { buildReminderEmail, REMINDER_BATCH, reminderWindow } from "../feedback-reminder.ts";
import type { Notifier } from "../../notifications/interfaces/notifier.interface.ts";
import type { ReminderRunResult } from "../interfaces/reminder-run-result.interface.ts";
import type { ReminderStore } from "../interfaces/reminder-store.interface.ts";

/** Claims each report before sending so overlapping runs never email twice; any failure releases it for the next run. */
export async function sendFeedbackReminders(ctx: { store: ReminderStore; notifier: Pick<Notifier, "email">; now: Date; appUrl: string }): Promise<ReminderRunResult> {
  const { store, notifier, now, appUrl } = ctx;
  const result: ReminderRunResult = { sent: 0, failed: 0, skipped: 0 };
  for (const candidate of await store.listReminderCandidates(reminderWindow(now), REMINDER_BATCH)) {
    if (!await store.claimReminder(candidate.submissionId, now.toISOString())) { result.skipped++; continue; }
    try {
      const to = await store.ownerEmail(candidate.ownerId);
      if (!to) { result.skipped++; continue; }
      const sent = await notifier.email(buildReminderEmail({
        to, itemName: candidate.itemName, collectorNames: candidate.collectorNames,
        url: `${appUrl}/reports/${candidate.submissionId}/rekomendasi`,
      }));
      if (!sent.ok) throw new Error(sent.error);
      result.sent++;
    } catch (error) {
      console.error("[reminders] submission", candidate.submissionId, error instanceof Error ? error.message : error);
      result.failed++;
      await store.releaseReminder(candidate.submissionId).catch(() => {});
    }
  }
  return result;
}
