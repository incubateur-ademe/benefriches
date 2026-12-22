import type { SoilsDistribution, SoilType } from "shared";

export type GetSoilsCarbonStoragePayload = {
  cityCode: string;
  soils: SoilsDistribution;
};

export type SoilsCarbonStorageResult = {
  totalCarbonStorage: number;
  soilsStorage: {
    type: SoilType;
    surfaceArea: number;
    carbonStorage: number;
    carbonStorageInTonPerSquareMeters: number;
  }[];
};

// Matched on `name`, the part of a thrown error that survives a rejected thunk's serialization
const CARBON_STORAGE_DATA_UNAVAILABLE_ERROR = "CarbonStorageDataUnavailableError";

export class CarbonStorageDataUnavailableError extends Error {
  override name = CARBON_STORAGE_DATA_UNAVAILABLE_ERROR;
}

export const getCarbonStorageFailureState = (error: { name?: string }) =>
  error.name === CARBON_STORAGE_DATA_UNAVAILABLE_ERROR ? "unavailable" : "error";

export interface SoilsCarbonStorageGateway {
  getForCityCodeAndSoils(payload: GetSoilsCarbonStoragePayload): Promise<SoilsCarbonStorageResult>;
}
