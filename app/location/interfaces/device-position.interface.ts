import type { Coordinates } from "./coordinates.interface";

export interface DevicePosition {
  coordinates: Coordinates;
  /** Estimated accuracy radius in meters. */
  accuracy: number;
}
