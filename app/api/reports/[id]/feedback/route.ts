import { getServerSession } from "@/lib/auth/server-session";
import { getAdminClient } from "@/lib/supabase-admin";
import { validateFeedback } from "@/lib/collector/feedback";
import { submitFeedback } from "@/lib/collector/services/feedback";
import { createSupabaseFeedbackStore } from "@/lib/collector/supabase-feedback-store";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const reply = (body: object, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request, { params }: RouteContext<"/api/reports/[id]/feedback">) {
  try {
    const { user } = await getServerSession();
    if (!user) return reply({ error: "Masuk terlebih dahulu." }, 401);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Gunakan format JSON." }, 400);
    const { id } = await params;
    const payload = await request.json().catch(() => null);
    const collectorId = payload?.collector_id;
    if (!uuid.test(id) || typeof collectorId !== "string" || !uuid.test(collectorId)) return reply({ error: "ID tidak valid." }, 400);
    const input = validateFeedback(payload);
    if (!input.ok) return reply({ error: input.error, field: input.field }, 400);
    const result = await submitFeedback(createSupabaseFeedbackStore(getAdminClient()), new Date(), user.id, id, collectorId, input.value);
    if (result.kind === "not_found") return reply({ error: "Laporan tidak ditemukan." }, 404);
    if (result.kind === "not_contacted") return reply({ error: "Hubungi pengepul ini lewat WhatsApp dulu sebelum memberi ulasan." }, 403);
    if (result.kind === "too_early") return reply({ error: "Tunggu 24 jam sejak menghubungi sebelum melaporkan tidak dibalas.", field: "outcome" }, 409);
    return reply({ completed: result.completed }, 200);
  } catch (error) {
    console.error("[reports:feedback]", error);
    return reply({ error: "Ulasan belum dapat disimpan. Coba lagi." }, 503);
  }
}
