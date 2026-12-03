import type { FeedbackOutcome } from "@/lib/collector/interfaces/feedback-outcome.type";

export interface FeedbackFormState {
  outcome: FeedbackOutcome | "";
  rating: number | null;
  review: string;
  price: string;
  complete: boolean;
}
