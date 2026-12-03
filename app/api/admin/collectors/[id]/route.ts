import { requireAdmin } from "@/lib/auth/require-admin";
import { adminJson, readJsonObject } from "@/lib/collector/admin-server";
import { validateCollectorDetails } from "@/lib/collector/registration";
import { getAdminClient } from "@/lib/supabase-admin";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const body = await readJsonObject(request);
  if (!body) return adminJson({ error: "Kiriman tidak dapat dibaca." }, 400);
  let patch;
  if (Object.hasOwn(body, "active")) {
    if (typeof body.active !== "boolean" || Object.keys(body).length !== 1) {
      return adminJson({ error: "Status tidak valid." }, 400);
    }
    patch = { active: body.active };
  } else if (Object.hasOwn(body, "feedbackReset")) {
    if (body.feedbackReset !== true || Object.keys(body).length !== 1) return adminJson({ error: "Permintaan tidak valid." }, 400);
    // Earlier reports no longer count toward auto-hide, so the collector shows again.
    patch = { feedback_reset_at: new Date().toISOString() };
  } else {
    const fields = new FormData();
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string" || typeof value === "boolean") fields.set(key, String(value));
    }
    const result = validateCollectorDetails(fields);
    if ("errors" in result) return adminJson({ errors: result.errors, error: "Periksa data toko." }, 400);
    patch = result.details;
  }
  const { id } = await params;
  try {
    const { data, error } = await getAdminClient().from("collectors").update(patch).eq("id", id).select("id").maybeSingle();
    if (error?.code === "23505") return adminJson({ errors: {phone: "Nomor WhatsApp ini sudah terdaftar."}, error: "Periksa nomor WhatsApp." }, 409);
    if (error) throw error;
    return data ? adminJson({ status: "updated" }) : adminJson({ error: "Pengepul tidak ditemukan." }, 404);
  } catch {
    return adminJson({ error: "Perubahan gagal disimpan." }, 503);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const { data, error } = await getAdminClient().from("collectors").delete().eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    return data ? adminJson({ status: "deleted" }) : adminJson({ error: "Pengepul tidak ditemukan." }, 404);
  } catch {
    return adminJson({ error: "Pengepul gagal dihapus." }, 503);
  }
}
