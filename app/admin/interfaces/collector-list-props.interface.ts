import type { CollectorRecord } from "./collector-record.interface";

export interface CollectorListProps {
  collectors: CollectorRecord[];
  onChanged: () => Promise<void>;
}
