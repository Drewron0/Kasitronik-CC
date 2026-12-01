import "server-only";
import { getAdminClient } from "@/lib/supabase-admin";
import type { CollectorRecord } from "../interfaces/collector-record.interface";

/** Call only after checking the administrator's role. */
export async function listCollectors(): Promise<CollectorRecord[]> {
  const rows: CollectorRecord[] = [];
  const pageSize = 200;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await getAdminClient().from("collectors")
      .select("id,name,phone,address,latitude,longitude,pickup_available,active")
      .order("active").order("created_at", { ascending: false }).order("id")
      .range(start, start + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}
