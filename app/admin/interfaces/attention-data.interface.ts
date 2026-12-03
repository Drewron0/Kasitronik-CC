import type { AdminProblem } from "@/lib/collector/interfaces/admin-problem.interface";
import type { HiddenCollector } from "@/lib/collector/interfaces/hidden-collector.interface";
import type { UnclaimedReport } from "./unclaimed-report.interface";

export interface AttentionData {
  unclaimed: UnclaimedReport[];
  problems: AdminProblem[];
  hidden: HiddenCollector[];
}
