export interface RecommendationCardProps {
  reportId: string;
  shop: {
    id: string;
    name: string;
    address: string | null;
    distanceKm: number;
    pickupAvailable: boolean;
    waUrl: string;
  };
}
