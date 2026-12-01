import type { CollectorRecord } from "./collector-record.interface";

export interface CollectorEditorProps {
  collector: CollectorRecord;
  onClose: () => void;
  onChanged: () => Promise<void>;
}
