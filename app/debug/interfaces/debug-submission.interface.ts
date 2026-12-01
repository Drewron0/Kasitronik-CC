import type { DebugStatus } from "../status";

export interface DebugSubmissionRow {
  id: string;
  item_name: string;
  status: DebugStatus;
}
