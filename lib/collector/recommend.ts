import type { Coordinates } from "../../app/location/interfaces/coordinates.interface.ts";
import { isCoordinates } from "../../app/location/location.ts";
import { distanceKm } from "./geo.ts";
import { MAX_SEARCH_RADIUS_KM, RECOMMENDATION_MAX } from "./rules.ts";

export function rankCollectors<T extends Coordinates & { id: string; active: boolean }>(
  collectors: T[], origin: Coordinates,
  { limit = RECOMMENDATION_MAX, maxRadiusKm = MAX_SEARCH_RADIUS_KM } = {},
) {
  return collectors.filter(shop => shop.active && isCoordinates(shop))
    .map(shop => ({ ...shop, distanceKm: distanceKm(origin, shop) }))
    .filter(shop => shop.distanceKm <= maxRadiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm || a.id.localeCompare(b.id))
    .slice(0, limit);
}
