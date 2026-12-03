export interface ReminderCandidate {
  submissionId: string;
  ownerId: string;
  itemName: string;
  /** Collectors contacted in the window that still have no feedback for this report. */
  collectorNames: string[];
}
