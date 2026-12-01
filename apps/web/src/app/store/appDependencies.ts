import { BENEFRICHES_ENV } from "@/app/envVars";
import { HttpAdminService } from "@/features/admin/infrastructure/admin-service/HttpAdminService";
import { MatomoAnalytics } from "@/features/analytics/infrastructure/MatomoAnalytics";
import { NoopAnalytics } from "@/features/analytics/infrastructure/NoopAnalytics";
import { LocalStorageAppSettings } from "@/features/app-settings/infrastructure/LocalStorageAppSettings";
import HttpCreateDemoReconversionProjectService from "@/features/create-project/infrastructure/create-demo-project-service/HttpCreateDemoReconversionProjectService";
import { ExpectedPhotovoltaicPerformanceApi } from "@/features/create-project/infrastructure/photovoltaic-performance-service/photovoltaicPerformanceApi";
import { HttpSaveReconversionProjectService } from "@/features/create-project/infrastructure/save-project-service/HttpSaveReconversionProjectService";
import { HttpSitesService } from "@/features/create-project/infrastructure/sites-service/HttpSiteService";
import { HttpCreateSiteApi } from "@/features/create-site/infrastructure/create-site-service/HttpCreateSiteApi";
import { HttpLifecycleEmailsService } from "@/features/lifecycle-emails/infrastructure/lifecycle-emails-service/HttpLifecycleEmailsService";
import { HttpSiteEvaluationApi } from "@/features/my-evaluations/infrastructure/projects-list-service/HttpSiteEvaluationApi";
import { HttpAuthService } from "@/features/onboarding/infrastructure/auth-service/HttpAuthService";
import { HttpCreateUserService } from "@/features/onboarding/infrastructure/create-user-service/HttpCreateUserService";
import { HttpCurrentUserService } from "@/features/onboarding/infrastructure/current-user-service/HttpCurrentUserService";
import { HttpProjectFeaturesService } from "@/features/projects/infrastructure/project-features-service/HttpProjectFeaturesService";
import { HttpQuickUrbanProjectImpactsService } from "@/features/projects/infrastructure/quick-urban-project-impacts-service/HttpQuickUrbanProjectImpactsService";
import { HttpReconversionProjectImpactsApi } from "@/features/projects/infrastructure/reconversion-project-impacts-service/HttpReconversionProjectImpactsService";
import { OpenStreetMapSiteMapImageService } from "@/features/projects/infrastructure/site-map-image-service/OpenStreetMapSiteMapImageService";
import { HttpUrbanSprawlImpactsComparisonService } from "@/features/projects/infrastructure/urban-sprawl-impacts-comparison-service/HttpUrbanSprawlImpactsComparisonService";
import { HttpReconversionCompatibilityEvaluation } from "@/features/reconversion-compatibility/infra/reconversion-compatibility-evaluation/HttpReconversionCompatibilityEvaluation";
import { HttpSiteService } from "@/features/sites/infra/site-service/HttpSiteService";
import { CrispSupportChatService } from "@/features/support/infrastructure/support-chat-service/CrispSupportChatService";
import { NoopSupportChatService } from "@/features/support/infrastructure/support-chat-service/NoopSupportChatService";
import { HttpUpdateReconversionProjectService } from "@/features/update-project/infrastructure/update-project-service/HttpUpdateReconversionProjectService";
import { HttpUpdateSiteService } from "@/features/update-site/infrastructure/update-site-service/HttpUpdateSiteService";
import { CreateFeatureAlertService } from "@/features/user-feature-alerts/infrastructure/create-feature-alert-service/CreateFeatureAlertService";
import { MunicipalityDataService } from "@/shared/infrastructure/administrative-division-service/municipalityDataService";
import { HttpDuplicateProjectService } from "@/shared/infrastructure/duplicate-project-service/HttpDuplicateProjectService";
import { SoilsCarbonStorageApi } from "@/shared/infrastructure/soils-carbon-storage-service/soilsCarbonStorageApi";

import type { AppDependencies } from "./store";

export const appDependencies: AppDependencies = {
  adminService: new HttpAdminService(),
  appSettingsService: new LocalStorageAppSettings(),
  authService: new HttpAuthService(),
  soilsCarbonStorageService: new SoilsCarbonStorageApi(),
  createSiteService: new HttpCreateSiteApi(),
  getSiteByIdService: new HttpSitesService(),
  siteEvaluationService: new HttpSiteEvaluationApi(),
  saveReconversionProjectService: new HttpSaveReconversionProjectService(),
  createDemoReconversionProjectService: new HttpCreateDemoReconversionProjectService(),
  reconversionProjectImpacts: new HttpReconversionProjectImpactsApi(),
  photovoltaicPerformanceService: new ExpectedPhotovoltaicPerformanceApi(),
  municipalityDataService: new MunicipalityDataService(),
  currentUserService: new HttpCurrentUserService(),
  createUserService: new HttpCreateUserService(),
  createUserFeatureAlertService: new CreateFeatureAlertService(),
  siteService: new HttpSiteService(),
  projectFeaturesService: new HttpProjectFeaturesService(),
  quickUrbanProjectImpactsService: new HttpQuickUrbanProjectImpactsService(),
  urbanSprawlImpactsComparisonService: new HttpUrbanSprawlImpactsComparisonService(),
  reconversionCompatibilityEvaluationService: new HttpReconversionCompatibilityEvaluation(),
  updateProjectService: new HttpUpdateReconversionProjectService(),
  duplicateProjectService: new HttpDuplicateProjectService(),
  updateSiteService: new HttpUpdateSiteService(),
  supportChatService: BENEFRICHES_ENV.crispEnabled
    ? new CrispSupportChatService(BENEFRICHES_ENV.crispWebsiteId)
    : new NoopSupportChatService(),
  lifecycleEmailsService: new HttpLifecycleEmailsService(),
  siteMapImageService: new OpenStreetMapSiteMapImageService(),
  analyticsService: (() => {
    const service = BENEFRICHES_ENV.matomoTrackingEnabled
      ? new MatomoAnalytics(BENEFRICHES_ENV.matomoSiteId, BENEFRICHES_ENV.matomoUrl)
      : new NoopAnalytics();
    service.init();
    return service;
  })(),
};
