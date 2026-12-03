export interface CollectorFeedbackStats {
  /** Average deal rating, one decimal; null without deals. */
  rating: number | null;
  reviewCount: number;
  /** Share of feedback where the collector replied (deal or refused); null without feedback since the last reset. */
  responseRate: number | null;
  feedbackCount: number;
  lowResponse: boolean;
  hidden: boolean;
  /** Newest public review texts, from deals only. */
  reviews: string[];
}
