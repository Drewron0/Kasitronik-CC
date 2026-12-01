import { isCoordinates } from "../../app/location/location.ts";
import type { CollectorRegisterResult } from "../../app/pengepul/daftar/interfaces/collector-register-result.interface.ts";
import type { CollectorDetails } from "./interfaces/collector-details.interface.ts";
import { normalizeIndonesianPhone } from "./phone.ts";

export function validateCollectorDetails(form: FormData):
  { details: CollectorDetails } | { errors: NonNullable<CollectorRegisterResult["errors"]> } {
  function field(name: string) {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  }
  const errors: NonNullable<CollectorRegisterResult["errors"]> = {};
  const name = field("name");
  const phone = normalizeIndonesianPhone(field("phone"));
  const address = field("address");
  const latitude = field("latitude");
  const longitude = field("longitude");
  const point = { latitude: Number(latitude), longitude: Number(longitude) };
  const pickup = form.get("pickup_available");
  if (!name || name.length > 100) errors.name = "Isi nama toko antara 1 dan 100 karakter.";
  if (!phone) errors.phone = "Masukkan nomor WhatsApp seluler Indonesia yang valid.";
  if (!address || address.length > 500) errors.address = "Isi alamat toko antara 1 dan 500 karakter.";
  if (!latitude || !longitude || !isCoordinates(point)) errors.location = "Pilih titik toko pada peta atau isi koordinat yang valid.";
  if (pickup !== null && pickup !== "on" && pickup !== "true" && pickup !== "false") {
    errors.pickup_available = "Pilih layanan penjemputan yang tersedia.";
  }
  if (!phone || Object.keys(errors).length) return { errors };
  return { details: { name, phone, address, ...point, pickup_available: pickup === "on" || pickup === "true" } };
}

export async function registerPendingCollector(
  form: FormData,
  insert: (row: CollectorDetails & { active: false }) => Promise<{ code: string } | null>,
): Promise<CollectorRegisterResult> {
  const result = validateCollectorDetails(form);
  if ("errors" in result) return result;
  try {
    const error = await insert({ ...result.details, active: false });
    if (!error) return { success: true };
    if (error.code === "23505") return { errors: { phone: "Nomor WhatsApp ini sudah terdaftar." } };
  } catch {
    // Network failures and unavailable configuration share the same retry action.
  }
  return { message: "Pendaftaran belum tersimpan. Coba kirim kembali." };
}
