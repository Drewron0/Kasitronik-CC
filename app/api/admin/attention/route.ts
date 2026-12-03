import { requireAdmin } from "@/lib/auth/require-admin";
import { adminJson, getAdminStore } from "@/lib/collector/admin-server";
import { listAttention } from "@/lib/collector/services/admin";
import { listHiddenCollectors } from "@/lib/collector/supabase-feedback-store";
import { getAdminClient } from "@/lib/supabase-admin";

/** Auto-hidden collectors are extra; a missing feedback table must not break the rest of the list. */
async function hiddenCollectors() {
  try {
    return await listHiddenCollectors(getAdminClient(), new Date());
  } catch (error) {
    console.error("[admin:attention:hidden]", error);
    return [];
  }
}

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const [{ unclaimed, problems }, hidden] = await Promise.all([listAttention(getAdminStore()), hiddenCollectors()]);
    return adminJson({
      unclaimed: unclaimed.map(s => ({ id: s.id, itemName: s.itemName, quantity: s.quantity, district: s.district, address: s.address, createdAt: s.createdAt })),
      problems,
      hidden,
    });
  } catch (error) {
    console.error("[admin:attention]", error);
    return adminJson({ error: "Daftar perhatian gagal dimuat." }, 503);
  }
}
