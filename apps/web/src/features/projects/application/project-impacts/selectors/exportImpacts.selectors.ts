import { createSelector } from "@reduxjs/toolkit";

import type { RootState } from "@/app/store/store";
import type { SocioEconomicImpactsByBearerListView } from "@/features/projects/core/projectImpactsSocioEconomic";
import type { SiteFeatures } from "@/features/sites/core/site.types";

import type { EconomicBalanceByCategory } from "../../../core/projectImpactsEconomicBalance";
import type { EnvironmentalImpactMetricsByListViewCategory } from "../../../core/projectImpactsEnvironmental";
import type { SocialImpactMetricsByListViewCategory } from "../../../core/projectImpactsSocial";
import type { ProjectFeatures } from "../../../core/projects.types";
import {
  selectSocioEconomicProjectImpactsListView,
  selectEconomicBalanceProjectImpacts,
  selectEnvironmentalProjectImpacts,
  selectSocialProjectImpacts,
} from "./projectImpacts.selectors";

export type LoadingState = "idle" | "loading" | "success" | "error";

type ExportImpactsView = {
  loadingState: LoadingState;
  projectFeatures: ProjectFeatures | undefined;
  siteFeatures: SiteFeatures | undefined;
  evaluationPeriodInYears: number | undefined;
  impacts: {
    economicBalance: EconomicBalanceByCategory;
    environment: EnvironmentalImpactMetricsByListViewCategory;
    socioEconomic: SocioEconomicImpactsByBearerListView;
    social: SocialImpactMetricsByListViewCategory;
  };
};

// Idle if any is idle, then loading if any is loading, success when all succeeded, error otherwise.
export const combineLoadingStates = (...states: LoadingState[]): LoadingState => {
  if (states.includes("idle")) return "idle";
  if (states.includes("loading")) return "loading";
  if (states.every((state) => state === "success")) return "success";
  return "error";
};

// The project and site features both export documents are built from, once both are loaded.
export const selectExportFeatures = createSelector(
  [(state: RootState) => state.projectFeatures, (state: RootState) => state.siteFeatures],
  (projectFeaturesState, siteFeaturesState) => ({
    loadingState: combineLoadingStates(
      projectFeaturesState.dataLoadingState,
      siteFeaturesState.dataLoadingState,
    ),
    projectFeatures:
      projectFeaturesState.dataLoadingState === "success" ? projectFeaturesState.data : undefined,
    siteFeatures:
      siteFeaturesState.dataLoadingState === "success" ? siteFeaturesState.siteData : undefined,
  }),
);

export const selectExportImpactsView = createSelector(
  [
    selectExportFeatures,
    (state: RootState) => state.projectImpacts.evaluationPeriod,
    selectEconomicBalanceProjectImpacts,
    selectSocioEconomicProjectImpactsListView,
    selectEnvironmentalProjectImpacts,
    selectSocialProjectImpacts,
  ],
  (
    { loadingState, projectFeatures, siteFeatures },
    evaluationPeriod,
    economicBalance,
    socioEconomicImpacts,
    environmentImpacts,
    socialImpacts,
  ): ExportImpactsView => ({
    loadingState,
    projectFeatures,
    siteFeatures,
    evaluationPeriodInYears: evaluationPeriod,
    impacts: {
      economicBalance,
      socioEconomic: socioEconomicImpacts,
      environment: environmentImpacts,
      social: socialImpacts,
    },
  }),
);
