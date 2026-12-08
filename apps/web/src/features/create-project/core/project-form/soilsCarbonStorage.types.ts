import type { SoilsCarbonStorageResult } from "@/shared/core/gateways/SoilsCarbonStorageGateway";

export type { SoilsCarbonStorageResult } from "@/shared/core/gateways/SoilsCarbonStorageGateway";

export type CurrentAndProjectedSoilsCarbonStorageResult = {
  current: SoilsCarbonStorageResult;
  projected: SoilsCarbonStorageResult;
};
