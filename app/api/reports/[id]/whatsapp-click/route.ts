import { getServerSession } from "@/lib/auth/server-session";
import { getAdminClient } from "@/lib/supabase-admin";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const reply = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { client, user } = await getServerSession();
    if (!user) return reply("Masuk terlebih dahulu.", 401);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply("Gunakan format JSON.", 400);
    const { id } = await params;
    const payload = await request.json().catch(() => null);
    const collectorId = payload?.collector_id;
    if (!uuid.test(id) || typeof collectorId !== "string" || !uuid.test(collectorId)) return reply("ID tidak valid.", 400);
    const report = await client.from("item_submissions").select("id").eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (report.error) throw report.error;
    if (!report.data) return reply("Laporan tidak ditemukan.", 404);
    const admin = getAdminClient();
    const shop = await admin.from("collectors").select("id").eq("id", collectorId).eq("active", true).maybeSingle();
    if (shop.error) throw shop.error;
    if (!shop.data) return reply("Pengepul tidak tersedia.", 404);
    const click = await admin.from("whatsapp_clicks").insert({ submission_id: id, collector_id: collectorId });
    if (click.error) throw click.error;
    return new Response(null, { status: 204 });
  } catch {
    return reply("Klik belum dapat dicatat.", 503);
  }
}
