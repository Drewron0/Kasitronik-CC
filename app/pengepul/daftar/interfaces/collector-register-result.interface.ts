export interface CollectorRegisterResult {
  success?: boolean;
  errors?: Partial<Record<"name" | "phone" | "address" | "location" | "pickup_available", string>>;
  message?: string;
}
