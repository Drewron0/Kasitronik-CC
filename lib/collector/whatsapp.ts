import { categories, conditions } from "../../app/reports/item-details.ts";
import type { WhatsappOfferInput } from "./interfaces/whatsapp-offer-input.interface.ts";

function formatCoord(value: number): string {
  return String(Number(value.toFixed(6)));
}

export function buildWhatsappOfferMessage({ name, details, location, photoUrl, pickupAvailable }: WhatsappOfferInput) {
  const point = location.coordinates;
  const weight = details.weightKind === "actual" ? details.weightKg + " kg (hasil timbangan)"
    : details.weightKind === "estimate" ? details.weightMinKg + "-" + details.weightMaxKg + " kg (perkiraan)" : "";

  const detailLines = [
    "*Detail Barang:*",
    `Nama: ${details.itemName}${details.brandModel?.trim() ? " (" + details.brandModel.trim() + ")" : ""}`,
    "Kategori: " + (categories[details.category as keyof typeof categories] ?? details.category),
    "Jumlah: " + details.quantity + " unit",
    "Kondisi: " + (conditions[details.condition as keyof typeof conditions] ?? details.condition),
    weight && "Berat: " + weight,
    details.notes?.trim() && "Catatan: " + details.notes.trim(),
  ].filter(Boolean).join("\n");

  const locationLines = [
    "*Lokasi Penjemputan:*",
    location.address,
    location.instructions?.trim() && "Patokan: " + location.instructions.trim(),
    point && `Maps: https://maps.google.com/?q=${formatCoord(point.latitude)},${formatCoord(point.longitude)}`,
  ].filter(Boolean).join("\n");

  return [
    `Halo *${name}*, saya ingin menawarkan barang elektronik bekas melalui Kasitronik.`,
    detailLines,
    locationLines,
    photoUrl && "Foto: " + photoUrl,
    pickupAvailable ? "Apakah berminat dan bisa menjemput barang ini? Terima kasih."
      : "Apakah barang ini bisa saya antar ke toko? Terima kasih.",
  ].filter(Boolean).join("\n\n");
}

export function buildWhatsappUrl(phone62: string, message: string) {
  return `https://wa.me/${phone62}?text=${encodeURIComponent(message)}`;
}
