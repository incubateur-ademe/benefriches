// Common DTOs
export {
  idPathParamSchema,
  type IdPathParam,
  cityCodeParamSchema,
  type CityCodeParam,
} from "./common";

// Auth DTOs
export {
  registerUserRequestDtoSchema,
  type RegisterUserRequestDto,
  sendAuthLinkRequestDtoSchema,
  type SendAuthLinkRequestDto,
  getCurrentUserResponseDtoSchema,
  type GetCurrentUserResponseDto,
} from "./auth";

// Admin DTOs
export * from "./admin";

// Sites DTOs
export {
  createCustomSiteDtoSchema,
  type CreateCustomSiteDto,
  updateCustomSiteDtoSchema,
  type UpdateCustomSiteDto,
  createExpressSiteDtoSchema,
  type CreateExpressSiteDto,
  getSiteFeaturesResponseDtoSchema,
  type GetSiteFeaturesResponseDto,
  getSiteViewResponseDtoSchema,
  type GetSiteViewResponseDto,
  getSiteRealEstateValuationResponseDtoSchema,
  type GetSiteRealEstateValuationResponseDto,
  getFricheInactionCostResponseDtoSchema,
  type GetFricheInactionCostDto,
  type GetSiteImpactsDto,
} from "./sites";

// Site Evaluations DTOs
export {
  getUserSiteEvaluationsResponseDtoSchema,
  type GetUserSiteEvaluationsResponseDto,
} from "./site-evaluations";

// Urban Sprawl Impacts Comparison DTOs
export {
  getUrbanSprawlImpactsComparisonDtoSchema,
  type UrbanSprawlImpactsComparisonResultDto,
} from "./urban-sprawl-impacts-comparison";

// Site Actions DTOs
export { updateSiteActionStatusDtoSchema, type UpdateSiteActionStatusDto } from "./site-actions";

// City Reference Data DTOs
export {
  getCityReferenceDataResponseDtoSchema,
  type GetCityReferenceDataResponseDto,
} from "./city-reference-data";

// Reconversion Projects DTOs
export {
  createReconversionProjectRequestDtoSchema,
  type CreateReconversionProjectRequestDto,
  type GetReconversionProjectFeaturesResponseDto,
  type GetReconversionProjectImpactsResultDto,
  reportImpactsExportedRequestDtoSchema,
  type ReportImpactsExportedRequestDto,
} from "./reconversion-projects";

export {
  getPeriodicityStatsRequestDtoSchema,
  type GetPeriodicityStatsRequestDto,
  getPeriodicityStatsResponseDtoSchema,
  type GetPeriodicityStatsResponseDto,
} from "./stats";

// Lifecycle emails DTOs
export {
  unsubscribeFromLifecycleEmailsRequestDtoSchema,
  type UnsubscribeFromLifecycleEmailsRequestDto,
  unsubscribeFromLifecycleEmailsErrorCodeSchema,
  type UnsubscribeFromLifecycleEmailsErrorCode,
} from "./lifecycle-emails";
