import { formatRupiah } from "../../../lib/notifications/format.ts";

export function formatPriceLabel(price: number | null): string {
  return price === null ? "Diberikan gratis" : formatRupiah(price);
}
