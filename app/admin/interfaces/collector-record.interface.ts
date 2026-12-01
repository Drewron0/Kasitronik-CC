export interface CollectorRecord {
  id: string;
  name: string;
  phone: string;
  active: boolean;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  pickup_available: boolean;
}
