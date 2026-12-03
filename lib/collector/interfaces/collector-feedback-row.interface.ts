import type { FeedbackOutcome } from "./feedback-outcome.type.ts";

export interface CollectorFeedbackRow {
  collectorId: string;
  ownerId: string;
  outcome: FeedbackOutcome;
  rating: number | null;
  review: string | null;
  priceIdr: number | null;
  updatedAt: string;
}
