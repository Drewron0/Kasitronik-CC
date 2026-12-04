import "server-only";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth/server-session";
import { getAdminClient } from "@/lib/supabase-admin";
import { isCoordinates } from "@/app/location/location";
import { signedPhotoUrl } from "@/app/collector/photo";
import { rankCollectors } from "@/lib/collector/recommend";
import { MAX_SEARCH_RADIUS_KM } from "@/lib/collector/rules";
import { buildWhatsappOfferMessage, buildWhatsappUrl } from "@/lib/collector/whatsapp";
import { buildShortPhotoUrl } from "@/lib/collector/photo-link";
import { orderRecommendations, priceReference } from "@/lib/collector/feedback";
import { loadDealPrices, loadReportContacts, summarizeCollectors } from "@/lib/collector/supabase-feedback-store";
import type { ItemDetails } from "@/app/reports/interfaces/item-details.interface";
import type { CollectorFeedbackStats } from "@/lib/collector/interfaces/collector-feedback-stats.interface";
import type { CollectorFeedbackRow } from "@/lib/collector/interfaces/collector-feedback-row.interface";
import type { PriceReference } from "@/lib/collector/interfaces/price-reference.interface";

async function nearbyCollectors(latitude: number) {
  const admin = getAdminClient();
  // A degree of latitude spans more than 110 km. Narrow the rows before Haversine ranking.
  const span = MAX_SEARCH_RADIUS_KM / 110;
  const query = () => admin.from("collectors")
    .select("id,name,phone,address,latitude,longitude,pickup_available,active")
    .eq("active", true).gte("latitude", latitude - span).lte("latitude", latitude + span)
    .not("longitude", "is", null).order("id");
  const pageSize = 250;
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query().range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

/** Feedback enriches the list but must never break it (for example before its migration runs). */
async function loadFeedback(reportId: string, collectorIds: string[], category: string, condition: string) {
  const now = new Date();
  const empty = { stats: new Map<string, CollectorFeedbackStats>(), firstClick: new Map<string, string>(),
    own: new Map<string, CollectorFeedbackRow>(), price: null as PriceReference | null };
  try {
    const admin = getAdminClient();
    const [stats, contacts, prices] = await Promise.all([
      summarizeCollectors(admin, collectorIds, now), loadReportContacts(admin, reportId), loadDealPrices(admin, category, condition, now),
    ]);
    return { stats, firstClick: contacts.firstClick, own: contacts.feedback, price: priceReference(prices) };
  } catch (error) {
    console.error("[recommendations:feedback]", error);
    return empty;
  }
}

export async function getRecommendations(id: string) {
  const { client, user } = await getServerSession();
  if (!user) redirect("/login?redirectTo=" + encodeURIComponent(`/reports/${id}/rekomendasi`));
  const { data: row, error } = await client.from("item_submissions")
    .select("id,item_name,category,condition,brand_model,quantity,weight_kind,weight_kg,weight_min_kg,weight_max_kg,notes,pickup_latitude,pickup_longitude,pickup_address,pickup_instructions,photo_path")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (error && error.code !== "22P02") return { unavailable: true } as const;
  if (!row) notFound();
  const coordinates = { latitude: row.pickup_latitude, longitude: row.pickup_longitude };
  const details: ItemDetails = {
    itemName: row.item_name, category: row.category, condition: row.condition, brandModel: row.brand_model ?? "",
    quantity: String(row.quantity), notes: row.notes ?? "", weightKind: row.weight_kind,
    weightKg: String(row.weight_kg ?? ""), weightMinKg: String(row.weight_min_kg ?? ""), weightMaxKg: String(row.weight_max_kg ?? ""),
  };
  const location = { coordinates, address: row.pickup_address ?? "", instructions: row.pickup_instructions ?? "" };
  if (!isCoordinates(coordinates)) return { details, missingLocation: true, cards: [], price: null } as const;
  try {
    const ranked = rankCollectors(await nearbyCollectors(coordinates.latitude), coordinates);
    const feedback = await loadFeedback(row.id, ranked.map(shop => shop.id), row.category, row.condition);
    const shops = orderRecommendations(ranked, feedback.stats);
    const signedUrl = shops.length ? await signedPhotoUrl(row.photo_path, 7 * 24 * 60 * 60) : null;
    const appUrl = process.env.APP_BASE_URL?.trim();
    const secret = process.env.SUPABASE_SECRET_KEY;
    const photoUrl = signedUrl && appUrl && secret ? buildShortPhotoUrl(appUrl, row.id, secret) : signedUrl;
    const cards = shops.map(shop => ({
      id: shop.id, name: shop.name, address: shop.address, distanceKm: shop.distanceKm, pickupAvailable: shop.pickup_available,
      waUrl: buildWhatsappUrl(shop.phone, buildWhatsappOfferMessage({ name: shop.name, details, location, photoUrl, pickupAvailable: shop.pickup_available })),
      stats: feedback.stats.get(shop.id) ?? null,
      contactedAt: feedback.firstClick.get(shop.id) ?? null,
      ownFeedback: feedback.own.get(shop.id) ?? null,
    }));
    return { details, missingLocation: false, cards, price: feedback.price } as const;
  } catch {
    return { unavailable: true } as const;
  }
}
