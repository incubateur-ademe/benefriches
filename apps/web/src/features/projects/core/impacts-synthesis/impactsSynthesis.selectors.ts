import { createSelector } from "@reduxjs/toolkit";

import type { RootState } from "@/app/store/store";
import type { SiteFeatures } from "@/features/sites/core/site.types";

import type { ProjectImpactsState } from "../../application/project-impacts/projectImpacts.reducer";
import type { LoadingState } from "../../application/project-impacts/selectors/exportImpacts.selectors";
import {
  combineLoadingStates,
  selectExportFeatures,
} from "../../application/project-impacts/selectors/exportImpacts.selectors";
import {
  selectImpactsContextData,
  selectImpactsCroppedByEvaluationPeriod,
} from "../../application/project-impacts/selectors/projectImpacts.selectors";
import type { ProjectFeatures } from "../projects.types";
import type { SiteLocation, SiteMapImage } from "../site-map/SiteMapImageGateway";
import { buildImpactsSynthesis } from "./buildImpactsSynthesis";
import type { ImpactsSynthesis } from "./impactsSynthesis.types";

type ImpactsSynthesisExportViewData = {
  loadingState: LoadingState;
  synthesis: ImpactsSynthesis | undefined;
  siteFeatures: SiteFeatures | undefined;
  projectFeatures: ProjectFeatures | undefined;
  // the coordinates the Aperçu tab's map reads (contextData.siteAddress)
  siteLocation: SiteLocation | undefined;
  // the map of siteLocation, once received
  siteMap: SiteMapImage | undefined;
  // the map is received or has failed, or there is no location to map: react-pdf generates the
  // file once, so the document waits for this
  isSiteMapSettled: boolean;
};

// The export requests the features, not the impacts: these come from the impacts page the export
// is opened from. Until they are there the document cannot be built, so it is still loading.
const getImpactsLoadingState = (
  impactsLoadingState: ProjectImpactsState["dataLoadingState"]["impacts"],
): LoadingState => {
  switch (impactsLoadingState) {
    case "idle":
    case "loading":
      return "loading";
    case "success":
      return "success";
    case "error":
    case "notFound":
      return "error";
  }
};

const selectSiteLocation = createSelector(
  [(state: RootState) => state.projectImpacts.contextData?.siteAddress],
  (siteAddress): ImpactsSynthesisExportViewData["siteLocation"] =>
    siteAddress?.lat === undefined || siteAddress.long === undefined
      ? undefined
      : { lat: siteAddress.lat, long: siteAddress.long },
);

const selectSiteMap = createSelector(
  [selectSiteLocation, (state: RootState) => state.projectImpacts.siteMap],
  (siteLocation, siteMap): Pick<ImpactsSynthesisExportViewData, "siteMap" | "isSiteMapSettled"> => {
    if (!siteLocation) return { siteMap: undefined, isSiteMapSettled: true };
    const isForSiteLocation =
      siteMap?.location.lat === siteLocation.lat && siteMap.location.long === siteLocation.long;
    if (!isForSiteLocation) return { siteMap: undefined, isSiteMapSettled: false };
    return { siteMap: siteMap.image, isSiteMapSettled: siteMap.loadingState !== "loading" };
  },
);

const selectImpactsSynthesis = createSelector(
  [
    selectImpactsContextData,
    (state: RootState) => state.projectImpacts.developmentScore,
    (state: RootState) => state.projectImpacts.evaluationPeriod,
    selectImpactsCroppedByEvaluationPeriod,
  ],
  (contextData, developmentScore, evaluationPeriod, impacts): ImpactsSynthesis | undefined => {
    if (!impacts || !contextData || !developmentScore) {
      return undefined;
    }

    return buildImpactsSynthesis({
      impacts,
      contextData,
      developmentScore,
      evaluationPeriodInYears: evaluationPeriod ?? impacts.projectionYears.length,
    });
  },
);

export const selectImpactsSynthesisExportViewData = createSelector(
  [
    selectExportFeatures,
    (state: RootState) => state.projectImpacts.dataLoadingState.impacts,
    selectImpactsSynthesis,
    selectSiteLocation,
    selectSiteMap,
  ],
  (
    { loadingState, projectFeatures, siteFeatures },
    impactsLoadingState,
    synthesis,
    siteLocation,
    { siteMap, isSiteMapSettled },
  ): ImpactsSynthesisExportViewData => ({
    loadingState: combineLoadingStates(loadingState, getImpactsLoadingState(impactsLoadingState)),
    synthesis,
    siteFeatures,
    projectFeatures,
    siteLocation,
    siteMap,
    isSiteMapSettled,
  }),
);
