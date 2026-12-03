import type { CollectorFeedbackRow } from "@/lib/collector/interfaces/collector-feedback-row.interface";
import type { CollectorFeedbackStats } from "@/lib/collector/interfaces/collector-feedback-stats.interface";

export interface RecommendationCardProps {
  reportId: string;
  shop: {
    id: string;
    name: string;
    address: string | null;
    distanceKm: number;
    pickupAvailable: boolean;
    waUrl: string;
    stats: CollectorFeedbackStats | null;
    contactedAt: string | null;
    ownFeedback: CollectorFeedbackRow | null;
  };
}
