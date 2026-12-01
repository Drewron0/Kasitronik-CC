import type { SubmissionItem } from "./submission-item.interface";

export interface SubmissionDetailModalProps {
  item: SubmissionItem | null;
  onClose: () => void;
  onRequestCancel?: (item: SubmissionItem) => void;
  onCompleted?: (id: string) => void;
}
