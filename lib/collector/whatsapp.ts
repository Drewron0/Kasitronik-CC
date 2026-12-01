import { categories, conditions } from "../../app/reports/item-details.ts";
import type { WhatsappOfferInput } from "./interfaces/whatsapp-offer-input.interface.ts";

export function buildWhatsappOfferMessage({ name, details, location, photoUrl, pickupAvailable }: WhatsappOfferInput) {
  const point = location.coordinates;
  const weight = details.weightKind === "actual" ? details.weightKg + " kg (hasil timbangan)"
    : details.weightKind === "estimate" ? details.weightMinKg + "-" + details.weightMaxKg + " kg (perkiraan)" : "";
  return [
    `Halo *${name}*, saya ingin menawarkan barang elektronik bekas melalui Kasitronik.`,
    "*Detail Barang:*",
    `Nama: ${details.itemName}${details.brandModel?.trim() ? " (" + details.brandModel.trim() + ")" : ""}`,
    "Kategori: " + (categories[details.category as keyof typeof categories] ?? details.category),
    "Jumlah: " + details.quantity + " unit",
    "Kondisi: " + (conditions[details.condition as keyof typeof conditions] ?? details.condition),
    weight && "Berat: " + weight,
    details.notes?.trim() && "Catatan: " + details.notes.trim(),
    "*Lokasi Penjemputan:*", location.address,
    location.instructions?.trim() && "Patokan: " + location.instructions.trim(),
    point && `Maps: https://maps.google.com/?q=${point.latitude},${point.longitude}`,
    photoUrl && "Foto: " + photoUrl,
    pickupAvailable ? "Apakah berminat dan bisa menjemput barang ini? Terima kasih."
      : "Apakah barang ini bisa saya antar ke toko? Terima kasih.",
  ].filter(Boolean).join("\n");
}

export function buildWhatsappUrl(phone62: string, message: string) {
  return `https://wa.me/${phone62}?text=${encodeURIComponent(message)}`;
}
