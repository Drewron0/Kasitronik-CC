import { canReportNoReply } from "../feedback.ts";
import type { FeedbackInput } from "../interfaces/feedback-input.interface.ts";
import type { FeedbackStore } from "../interfaces/feedback-store.interface.ts";
import type { SubmitFeedbackResult } from "../interfaces/submit-feedback-result.type.ts";

const OPEN_STATUSES = new Set(["pending", "accepted", "picked_up"]);

/** Only the report's owner, after contacting this collector through WhatsApp, may leave feedback. */
export async function submitFeedback(
  store: FeedbackStore, now: Date, ownerId: string, submissionId: string, collectorId: string, input: FeedbackInput,
): Promise<SubmitFeedbackResult> {
  const submission = await store.getOwnedSubmission(submissionId, ownerId);
  if (!submission) return { kind: "not_found" };
  const clickedAt = await store.firstClickAt(submissionId, collectorId);
  if (!clickedAt) return { kind: "not_contacted" };
  if (input.outcome === "no_reply" && !canReportNoReply(clickedAt, now)) return { kind: "too_early" };
  await store.upsertFeedback({
    submissionId, collectorId, ownerId, outcome: input.outcome, rating: input.rating,
    review: input.review, priceIdr: input.priceIdr, updatedAt: now.toISOString(),
  });
  const completed = input.complete && OPEN_STATUSES.has(submission.status) && await store.completeSubmission(submissionId);
  return { kind: "saved", completed };
}
