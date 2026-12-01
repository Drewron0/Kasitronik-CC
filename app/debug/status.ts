export const debugStatuses = ["pending", "completed", "cancelled"] as const;
export type DebugStatus = typeof debugStatuses[number];
export const labels = { pending: "Berjalan", completed: "Selesai", cancelled: "Dibatalkan" };

export function isDebugStatus(value: unknown): value is DebugStatus {
  return debugStatuses.some(status => status === value);
}
