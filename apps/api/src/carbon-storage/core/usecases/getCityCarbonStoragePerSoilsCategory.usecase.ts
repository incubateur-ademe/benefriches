import { roundTo2Digits, SoilType } from "shared";

import { fail, success } from "../../../shared-kernel/result";
import type { TResult } from "../../../shared-kernel/result";
import { UseCase } from "../../../shared-kernel/usecase";
import {
  CarbonStorageDataUnavailableError,
  CarbonStorageQuery,
} from "../gateways/CarbonStorageQuery";
import { mapSoilTypeToRepositorySoilCategory } from "../models/soilCategory";

type Request = {
  cityCode: string;
  soils: {
    surfaceArea: number;
    type: SoilType;
  }[];
};

export type GetCityCarbonStoragePerSoilsCategoryResult = TResult<
  {
    totalCarbonStorage: number;
    soilsCarbonStorage: {
      surfaceArea: number; // m²
      carbonStorage: number;
      carbonStorageInTonPerSquareMeters: number;
      type: SoilType;
    }[];
  },
  "CarbonStorageDataUnavailable"
>;

export class GetCityCarbonStoragePerSoilsCategoryUseCase implements UseCase<
  Request,
  GetCityCarbonStoragePerSoilsCategoryResult
> {
  private readonly carbonStorageQuery: CarbonStorageQuery;
  constructor(carbonStorageQuery: CarbonStorageQuery) {
    this.carbonStorageQuery = carbonStorageQuery;
  }

  async execute({ cityCode, soils }: Request): Promise<GetCityCarbonStoragePerSoilsCategoryResult> {
    let carbonStorage;
    try {
      carbonStorage = await this.carbonStorageQuery.getCarbonStorageForCity(
        cityCode,
        soils.map(({ type }) => mapSoilTypeToRepositorySoilCategory(type)),
      );
    } catch (error) {
      if (error instanceof CarbonStorageDataUnavailableError) {
        return fail("CarbonStorageDataUnavailable");
      }
      throw error;
    }

    const soilsCarbonStorage = soils.map(({ type, surfaceArea }) => {
      const entriesForCategory = carbonStorage.filter(
        ({ soilCategory }) => soilCategory === mapSoilTypeToRepositorySoilCategory(type),
      );
      const totalCarbonStoragePerHectare = entriesForCategory.reduce(
        (total, { carbonStorageInTonByHectare }) => total + carbonStorageInTonByHectare,
        0,
      );
      const carbonStorageInTonPerSquareMeters = totalCarbonStoragePerHectare / 10000;
      const totalForCategory = carbonStorageInTonPerSquareMeters * surfaceArea;
      return {
        type,
        surfaceArea,
        carbonStorage: totalForCategory,
        carbonStorageInTonPerSquareMeters,
      };
    });

    const totalCarbonStorage = Object.values(soilsCarbonStorage).reduce(
      (total, { carbonStorage }) => total + carbonStorage,
      0,
    );

    return success({
      totalCarbonStorage: roundTo2Digits(totalCarbonStorage),
      soilsCarbonStorage,
    });
  }
}
