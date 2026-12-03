import type { ReminderCandidate } from "./reminder-candidate.interface.ts";
import type { ReminderWindow } from "./reminder-window.interface.ts";

export interface ReminderStore {
  listReminderCandidates(window: ReminderWindow, limit: number): Promise<ReminderCandidate[]>;
  /** Sets feedback_reminded_at only if still empty; false when another run took it. */
  claimReminder(submissionId: string, at: string): Promise<boolean>;
  releaseReminder(submissionId: string): Promise<void>;
  ownerEmail(ownerId: string): Promise<string | null>;
}
