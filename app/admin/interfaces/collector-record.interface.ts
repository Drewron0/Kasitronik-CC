export interface CollectorRecord {
  id: string;
  name: string;
  phone: string;
  active: boolean;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  pickup_available: boolean;
  /** Removed from recommendations by resident reports until an admin shows it again. */
  autoHidden: boolean;
  responseRate: number | null;
}
