import "server-only";
import { getAdminClient } from "@/lib/supabase-admin";
import { summarizeCollectors } from "@/lib/collector/supabase-feedback-store";
import type { CollectorRecord } from "../interfaces/collector-record.interface";

/** Adds auto-hide state; a feedback failure leaves the list usable without it. */
async function withFeedback(rows: Omit<CollectorRecord, "autoHidden" | "responseRate">[]): Promise<CollectorRecord[]> {
  let stats = new Map<string, { hidden: boolean; responseRate: number | null }>();
  try {
    stats = await summarizeCollectors(getAdminClient(), rows.map(r => r.id), new Date());
  } catch (error) {
    console.error("[admin:collectors:feedback]", error);
  }
  return rows.map(r => ({ ...r, autoHidden: r.active && Boolean(stats.get(r.id)?.hidden), responseRate: stats.get(r.id)?.responseRate ?? null }));
}

/** Call only after checking the administrator's role. */
export async function listCollectors(): Promise<CollectorRecord[]> {
  const rows: Omit<CollectorRecord, "autoHidden" | "responseRate">[] = [];
  const pageSize = 200;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await getAdminClient().from("collectors")
      .select("id,name,phone,address,latitude,longitude,pickup_available,active")
      .order("active").order("created_at", { ascending: false }).order("id")
      .range(start, start + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return withFeedback(rows);
  }
}
