import { getServerSession } from "@/lib/auth/server-session";
import { isAdminUser } from "@/lib/auth/is-admin";
import { getAdminClient } from "@/lib/supabase-admin";
import { debugStatuses, isDebugStatus } from "@/app/debug/status";

async function debugOwner() {
  const { user } = await getServerSession();
  if (!user) return Response.json({ error: "Masuk dengan akun admin." }, { status: 401 });
  if (!isAdminUser(user)) return Response.json({ error: "Halaman ini khusus admin." }, { status: 403 });
  return user.id;
}

export async function GET() {
  const owner = await debugOwner();
  if (owner instanceof Response) return owner;
  const { data, error } = await getAdminClient().from("item_submissions")
    .select("id,item_name,status").eq("owner_id", owner).like("item_name", "QA %")
    .is("handover_code", null).is("collector_id", null).in("status", debugStatuses)
    .order("created_at", { ascending: false }).limit(50);
  if (error) return Response.json({ error: "Laporan uji gagal dimuat." }, { status: 503 });
  return Response.json({ submissions: data }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const owner = await debugOwner();
  if (owner instanceof Response) return owner;
  const input = await request.json().catch(() => null);
  if (!isDebugStatus(input?.status) || !isDebugStatus(input?.previous) ||
      typeof input?.id !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(input.id)) {
    return Response.json({ error: "Pilihan laporan atau status tidak valid." }, { status: 400 });
  }
  const { data, error } = await getAdminClient().from("item_submissions")
    .update({ status: input.status, completed_at: input.status === "completed" ? new Date().toISOString() : null })
    .eq("id", input.id).eq("owner_id", owner).eq("status", input.previous)
    .like("item_name", "QA %").is("handover_code", null).is("collector_id", null).select("id").maybeSingle();
  if (error) return Response.json({ error: "Status gagal disimpan." }, { status: 503 });
  if (!data) return Response.json({ error: "Laporan sudah berubah atau tidak tersedia. Muat ulang daftar." }, { status: 409 });
  return Response.json({ status: input.status });
}
