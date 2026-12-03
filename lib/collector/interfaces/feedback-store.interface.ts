import type { CollectorFeedbackRow } from "./collector-feedback-row.interface.ts";

export interface FeedbackStore {
  getOwnedSubmission(id: string, ownerId: string): Promise<{ id: string; status: string } | null>;
  /** Earliest WhatsApp click from this report to this collector, or null if never contacted. */
  firstClickAt(submissionId: string, collectorId: string): Promise<string | null>;
  upsertFeedback(entry: Omit<CollectorFeedbackRow, "collectorId"> & { submissionId: string; collectorId: string }): Promise<void>;
  /** Marks an open report completed; false when it was already closed. */
  completeSubmission(id: string): Promise<boolean>;
}
