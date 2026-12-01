import { requireAdmin } from "@/lib/auth/require-admin";
import { adminJson } from "@/lib/collector/admin-server";
import { listCollectors } from "@/app/admin/actions/list-collectors";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return adminJson({ collectors: await listCollectors() });
  } catch {
    return adminJson({ error: "Daftar pengepul gagal dimuat." }, 503);
  }
}
