import type { AddressResult } from "./address-result.interface";

export interface AddressSearchProps {
  disabled: boolean;
  onPick: (result: AddressResult) => void;
}
