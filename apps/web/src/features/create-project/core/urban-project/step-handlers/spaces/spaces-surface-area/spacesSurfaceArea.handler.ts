import { typedObjectKeys } from "shared";

import type { AnswersByStep } from "@/features/create-project/core/urban-project/urbanProjectSteps";
import { ReadStateHelper } from "@/shared/core/wizard-form/helpers/readState";

import type {
  AnswerStepHandler,
  StepHandlerParams,
  StepInvalidationRule,
} from "../../stepHandler.type";
import {
  getDeleteBuildingsRules,
  getReinstatementCostsRecomputationRules,
} from "../getCommonRules";

const STEP_ID = "URBAN_PROJECT_SPACES_SURFACE_AREA";

type SpacesSurfaceAreaDistribution = AnswersByStep[typeof STEP_ID]["spacesSurfaceAreaDistribution"];

const isSameDistribution = (
  previous: SpacesSurfaceAreaDistribution = {},
  next: SpacesSurfaceAreaDistribution = {},
) => {
  const spaces = new Set([...typedObjectKeys(previous), ...typedObjectKeys(next)]);
  return [...spaces].every((space) => (previous[space] ?? 0) === (next[space] ?? 0));
};

const getBuildingsRules = (
  params: StepHandlerParams,
  previousBuildingsFootprint: number,
  newBuildingsFootprint: number,
): StepInvalidationRule[] => {
  if (previousBuildingsFootprint === newBuildingsFootprint) {
    return [];
  }

  // The project no longer has buildings: every persisted buildings answer becomes meaningless,
  // including the buildings developer and the buildings resale ones.
  if (newBuildingsFootprint === 0) {
    return getDeleteBuildingsRules(params);
  }

  if (!ReadStateHelper.getStep(params.answers, "URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE")) {
    return [];
  }

  return [{ stepId: "URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE", action: "invalidate" }];
};

export const SpacesSurfaceAreaHandler = {
  stepId: STEP_ID,

  getPreviousStepId() {
    return "URBAN_PROJECT_SPACES_SELECTION";
  },

  getNextStepId() {
    return "URBAN_PROJECT_SPACES_SOILS_SUMMARY";
  },

  getDependencyRules(params, newAnswers) {
    const previousDistribution = ReadStateHelper.getStepAnswers(
      params.answers,
      STEP_ID,
    )?.spacesSurfaceAreaDistribution;
    const newDistribution = newAnswers.spacesSurfaceAreaDistribution;

    if (isSameDistribution(previousDistribution, newDistribution)) {
      return [];
    }

    // Generated reinstatement expenses derive from the project soils distribution, so any
    // surface reallocation makes them stale.
    return [
      ...getBuildingsRules(
        params,
        previousDistribution?.BUILDINGS ?? 0,
        newDistribution?.BUILDINGS ?? 0,
      ),
      ...getReinstatementCostsRecomputationRules(params),
    ];
  },
} satisfies AnswerStepHandler<typeof STEP_ID>;
