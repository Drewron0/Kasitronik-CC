import type { ItemDetails } from "../../../app/reports/interfaces/item-details.interface";
import type { PickupLocation } from "../../../app/location/interfaces/pickup-location.interface";

export interface WhatsappOfferInput {
  name: string;
  details: ItemDetails;
  location: Pick<PickupLocation, "coordinates" | "address" | "instructions">;
  photoUrl: string | null;
  pickupAvailable: boolean;
}
