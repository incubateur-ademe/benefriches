import { Controller, Get, Query, UnprocessableEntityException } from "@nestjs/common";
import { soilTypeSchema } from "shared";
// oxlint-disable-next-line api-conventions/no-local-dto-schema -- legacy local schemas, to move to packages/shared/src/api-dtos
import { z } from "zod";

import { GetCityCarbonStoragePerSoilsCategoryUseCase } from "src/carbon-storage/core/usecases/getCityCarbonStoragePerSoilsCategory.usecase";

const GetSoilsCarbonStorageDtoSchema = z.object({
  cityCode: z.string(),
  soils: z.array(
    z.object({
      surfaceArea: z.coerce.number().nonnegative(),
      type: soilTypeSchema,
    }),
  ),
});

type GetSoilsCarbonStorageDto = z.infer<typeof GetSoilsCarbonStorageDtoSchema>;

@Controller("carbon-storage")
export class CarbonStorageController {
  private readonly getCityCarbonStoragePerSoilsCategory: GetCityCarbonStoragePerSoilsCategoryUseCase;
  constructor(getCityCarbonStoragePerSoilsCategory: GetCityCarbonStoragePerSoilsCategoryUseCase) {
    this.getCityCarbonStoragePerSoilsCategory = getCityCarbonStoragePerSoilsCategory;
  }

  @Get("site-soils")
  async getSiteSoilsCarbonStorage(
    @Query({ schema: GetSoilsCarbonStorageDtoSchema }) query: GetSoilsCarbonStorageDto,
  ) {
    const { cityCode, soils } = query;
    const result = await this.getCityCarbonStoragePerSoilsCategory.execute({
      cityCode,
      soils,
    });

    if (result.isFailure()) {
      throw new UnprocessableEntityException({
        error: "CARBON_STORAGE_DATA_UNAVAILABLE",
        message: "No reliable carbon storage data for this city",
      });
    }

    const { totalCarbonStorage, soilsCarbonStorage } = result.getData();
    return {
      totalCarbonStorage,
      soilsStorage: soilsCarbonStorage,
    };
  }
}
