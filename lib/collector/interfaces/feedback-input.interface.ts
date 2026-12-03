import type { FeedbackOutcome } from "./feedback-outcome.type.ts";

export interface FeedbackInput {
  outcome: FeedbackOutcome;
  rating: number | null;
  review: string | null;
  priceIdr: number | null;
  complete: boolean;
}
