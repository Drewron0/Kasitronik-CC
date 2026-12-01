import { requestUser } from "@/lib/auth/request-user";
import { getCollectorContext } from "@/lib/collector/server";
import { completeByOwner } from "@/lib/collector/services/owner";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requestUser(request);
  if (!auth.ownerId) return Response.json({ error: auth.error }, { status: auth.status ?? 401 });
  const { id } = await params;
  try {
    const result = await completeByOwner(getCollectorContext(), auth.ownerId, id);
    if (result.kind === "not_found") return Response.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
    if (result.kind === "conflict") return Response.json({ error: "Status laporan sudah berubah." }, { status: 409 });
    return Response.json({ status: "completed" });
  } catch {
    return Response.json({ error: "Laporan gagal diselesaikan. Coba lagi." }, { status: 503 });
  }
}
