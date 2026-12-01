import type { SiteNature } from "shared";

import { createSiteCreationAction, createStepCompletedAction } from "../../actions/actionsUtils";

export const siteCreationInitiated = createSiteCreationAction<
  undefined | { createMode?: "custom" | "demo"; evaluationMode?: "impacts" }
>("init");

export const introductionStepCompleted = createStepCompletedAction("INTRODUCTION");

export const createModeSelectionCompleted = createStepCompletedAction<{
  createMode: "custom" | "demo";
}>("CREATE_MODE_SELECTION");

export const isFricheCompleted = createStepCompletedAction<{ isFriche: boolean }>("IS_FRICHE");
export const mutabilityOrImpactsSelectionCompleted = createStepCompletedAction<{
  useMutability: boolean;
}>("USE_MUTABILITY");

export const siteNatureCompleted = createStepCompletedAction<{ nature: SiteNature }>("SITE_NATURE");

export const impactsIntroductionStepCompleted = createStepCompletedAction("IMPACTS_INTRODUCTION");
