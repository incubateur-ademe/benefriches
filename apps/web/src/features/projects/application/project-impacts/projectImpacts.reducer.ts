import type { PayloadAction } from "@reduxjs/toolkit";
import { createReducer, isAnyOf } from "@reduxjs/toolkit";
import type {
  GetReconversionProjectImpactsResultDto,
  UrbanSprawlImpactsComparisonResultDto,
} from "shared";
import { getDefaultEvaluationPeriodInYears } from "shared";

import type { SiteLocation, SiteMapImage } from "../../core/site-map/SiteMapImageGateway";
import { siteMapImageRequested } from "../../core/site-map/siteMapImageRequested.action";
import { evaluationPeriodUpdated, reconversionProjectImpactsAnalysisRequested } from "./actions";
import { fetchQuickImpactsForUrbanProjectOnFriche } from "./actions/fetchQuickImpactsForUrbanProjectOnFriche.action";
import { urbanSprawlImpactsComparisonRequested } from "./actions/urbanSprawlImpactsComparisonRequested.action";

type LoadingState = "idle" | "loading" | "success" | "error";

export type ProjectImpactsState = {
  evaluationPeriod: number | undefined;
  dataLoadingState: {
    impacts: LoadingState | "notFound";
    urbanSprawlSimulation: LoadingState;
  };
  contextData?: GetReconversionProjectImpactsResultDto["contextData"];
  impacts?: GetReconversionProjectImpactsResultDto["impacts"];
  developmentScore?: GetReconversionProjectImpactsResultDto["developmentScore"];
  urbanSprawlSimulation?: UrbanSprawlImpactsComparisonResultDto;
  // map of the site printed in the PDF synthesis, for the location it was last requested for
  siteMap?: {
    location: SiteLocation;
    loadingState: Exclude<LoadingState, "idle">;
    image?: SiteMapImage;
  };
};

const isSameLocation = (a: SiteLocation | undefined, b: SiteLocation) =>
  a?.lat === b.lat && a.long === b.long;

export const getInitialState = (): ProjectImpactsState => {
  return {
    contextData: undefined,
    dataLoadingState: {
      impacts: "idle",
      urbanSprawlSimulation: "idle",
    },
    evaluationPeriod: undefined,
  };
};

export const projectImpactsReducer = createReducer(getInitialState(), (builder) => {
  builder.addCase(evaluationPeriodUpdated, (state, action: PayloadAction<number>) => {
    state.evaluationPeriod = action.payload;
  });

  builder.addCase(urbanSprawlImpactsComparisonRequested.pending, (state) => {
    state.dataLoadingState.urbanSprawlSimulation = "loading";
  });
  builder.addCase(urbanSprawlImpactsComparisonRequested.fulfilled, (state, action) => {
    state.dataLoadingState.urbanSprawlSimulation = "success";
    state.urbanSprawlSimulation = action.payload;
  });
  builder.addCase(urbanSprawlImpactsComparisonRequested.rejected, (state) => {
    state.dataLoadingState.urbanSprawlSimulation = "error";
  });

  /* map of the site, for the PDF synthesis: a late answer for another location is ignored */
  builder.addCase(siteMapImageRequested.pending, (state, action) => {
    state.siteMap = { location: action.meta.arg, loadingState: "loading" };
  });
  builder.addCase(siteMapImageRequested.fulfilled, (state, action) => {
    if (!isSameLocation(state.siteMap?.location, action.meta.arg)) return;
    state.siteMap = { location: action.meta.arg, loadingState: "success", image: action.payload };
  });
  builder.addCase(siteMapImageRequested.rejected, (state, action) => {
    if (!isSameLocation(state.siteMap?.location, action.meta.arg)) return;
    state.siteMap = { location: action.meta.arg, loadingState: "error" };
  });

  /* fetch reconversion project impacts */
  builder.addCase(reconversionProjectImpactsAnalysisRequested.rejected, (state, action) => {
    state.dataLoadingState.impacts = action.payload === "notFound" ? "notFound" : "error";
  });
  builder.addCase(fetchQuickImpactsForUrbanProjectOnFriche.rejected, (state) => {
    state.dataLoadingState.impacts = "error";
  });
  builder.addMatcher(
    isAnyOf(
      reconversionProjectImpactsAnalysisRequested.pending,
      fetchQuickImpactsForUrbanProjectOnFriche.pending,
    ),
    (state) => {
      state.dataLoadingState.impacts = "loading";
    },
  );
  builder.addMatcher(
    isAnyOf(
      reconversionProjectImpactsAnalysisRequested.fulfilled,
      fetchQuickImpactsForUrbanProjectOnFriche.fulfilled,
    ),
    (state, action) => {
      state.dataLoadingState.impacts = "success";
      state.impacts = action.payload.impacts;
      state.developmentScore = action.payload.developmentScore;
      state.contextData = action.payload.contextData;
      if (!state.evaluationPeriod) {
        state.evaluationPeriod = getDefaultEvaluationPeriodInYears(
          state.contextData.projectDevelopmentPlan.type,
        );
      }
    },
  );
});
