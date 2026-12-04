import { getAdminClient } from "@/lib/supabase-admin";
import { signedPhotoUrl } from "@/app/collector/photo";
import { verifyShortPhotoSignature } from "@/lib/collector/photo-link";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !UUID_RE.test(id)) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const url = new URL(request.url);
  if (!verifyShortPhotoSignature(id, url.searchParams.get("exp"), url.searchParams.get("sig"), secret)) {
    return new Response("Link foto tidak valid atau sudah kedaluwarsa.", { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  const { data } = await getAdminClient().from("item_submissions").select("photo_path").eq("id", id).maybeSingle();
  if (!data?.photo_path) {
    return new Response("Foto tidak ditemukan.", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const signed = await signedPhotoUrl(data.photo_path, 300);
  if (!signed) {
    return new Response("Foto sementara tidak tersedia.", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(null, {
    status: 302,
    headers: { Location: signed, "Cache-Control": "no-store" },
  });
}
