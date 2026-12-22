import { CarbonStorage, RepositorySoilCategoryType } from "../models/carbonStorage";

export interface CarbonStorageQuery {
  getCarbonStorageForCity(
    cityCode: string,
    soilCategories: RepositorySoilCategoryType[],
  ): Promise<CarbonStorage[]>;
}

export class CarbonStorageDataUnavailableError extends Error {
  constructor(cityCode: string) {
    super(`No reliable carbon storage data for city with code ${cityCode}`);
    this.name = "CarbonStorageDataUnavailableError";
  }
}
