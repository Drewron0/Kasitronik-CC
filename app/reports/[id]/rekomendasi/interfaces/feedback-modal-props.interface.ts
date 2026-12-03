import type { CollectorFeedbackRow } from "@/lib/collector/interfaces/collector-feedback-row.interface";

export interface FeedbackModalProps {
  reportId: string;
  collectorId: string;
  collectorName: string;
  initial: CollectorFeedbackRow | null;
  onClose: () => void;
}
