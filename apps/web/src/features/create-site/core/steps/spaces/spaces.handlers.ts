import type { SoilsDistribution, SoilType } from "shared";
import {
  getSoilsDistributionForAgriculturalOperationActivity,
  getSoilsDistributionForFricheActivity,
  getSoilsDistributionForNaturalAreaType,
  SurfaceAreaDistribution,
  typedObjectKeys,
} from "shared";

import { splitEvenly } from "@/shared/core/split-number/splitNumber";

import type { CustomAnswerStepId } from "../../custom/customSteps";
import type {
  CustomAnswerStepHandler,
  CustomStepHandlerContext,
} from "../../custom/stepHandlerRegistry";
import { ReadStateHelper } from "../../demo/demoFactory";

const computeSpacesFromSiteType = (siteData: CustomStepHandlerContext["siteData"]) => {
  const surfaceArea = siteData.surfaceArea ?? 0;
  let soilsDistribution: SoilsDistribution | undefined;

  switch (siteData.nature) {
    case "FRICHE":
      soilsDistribution = getSoilsDistributionForFricheActivity(
        surfaceArea,
        siteData.fricheActivity ?? "OTHER",
      );
      break;
    case "AGRICULTURAL_OPERATION":
      if (siteData.agriculturalOperationActivity) {
        soilsDistribution = getSoilsDistributionForAgriculturalOperationActivity(
          surfaceArea,
          siteData.agriculturalOperationActivity,
        );
      }
      break;
    case "NATURAL_AREA":
      if (siteData.naturalAreaType) {
        soilsDistribution = getSoilsDistributionForNaturalAreaType(
          surfaceArea,
          siteData.naturalAreaType,
        );
      }
      break;
  }

  return {
    soilsDistribution,
    soils: typedObjectKeys(soilsDistribution ?? {}),
  };
};

const computeSoilsDistributionFromSiteType = (props: {
  soils: SoilType[];
  surfaceArea: number;
}) => {
  const surfaceSplit = splitEvenly(props.surfaceArea, props.soils.length);
  const soilsDistribution: SoilsDistribution = {};
  props.soils.forEach((soilType, index) => {
    soilsDistribution[soilType] = surfaceSplit[index];
  });

  return soilsDistribution;
};

export const spacesHandlers = {
  // Cross-flow hand-off: when the site is an urban zone, the surface area is the last step this
  // registry owns — the wizard-form engine hands control to the urban-zone sub-flow right after
  // (see custom.reducer.ts's stepCompletionRequested case). getNextStepId still needs to return
  // a value known to this registry, so it self-targets; this "next" is never actually shown —
  // the reducer overrides `currentStep` immediately after applying this step's changes.
  SURFACE_AREA: {
    stepId: "SURFACE_AREA",
    getNextStepId: ({ context }) =>
      context.siteData.nature === "URBAN_ZONE" ? "SURFACE_AREA" : "SPACES_KNOWLEDGE",
    getDependencyRules(params, newAnswers) {
      const previousSurfaceArea = ReadStateHelper.getStepAnswers(
        params.answers,
        "SURFACE_AREA",
      )?.surfaceArea;

      const noChanges = previousSurfaceArea === newAnswers.surfaceArea;

      if (noChanges) {
        return [];
      }

      const spaceKnowledge = ReadStateHelper.getStep(params.answers, "SPACES_KNOWLEDGE");
      if (!spaceKnowledge?.completed) {
        return [];
      }

      if (spaceKnowledge?.payload?.knowsSpaces === false) {
        return [
          {
            stepId: "SPACES_KNOWLEDGE",
            action: "recompute",
          },
        ];
      }

      if (ReadStateHelper.getStepAnswers(params.answers, "SPACES_SELECTION")?.soils.length === 1) {
        return [
          {
            stepId: "SPACES_SELECTION",
            action: "recompute",
          },
        ];
      }

      const surfaceAreaDistribKnowledge = ReadStateHelper.getStep(
        params.answers,
        "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
      );
      if (!surfaceAreaDistribKnowledge?.completed) {
        return [];
      }
      if (surfaceAreaDistribKnowledge.payload?.knowsSurfaceAreas === false) {
        return [
          {
            stepId: "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
            action: "recompute",
          },
        ];
      }
      if (surfaceAreaDistribKnowledge) {
        return [
          {
            stepId: "SPACES_SURFACE_AREA_DISTRIBUTION",
            action: "invalidate",
          },
        ];
      }

      return [];
    },
  } satisfies CustomAnswerStepHandler<"SURFACE_AREA">,

  SPACES_KNOWLEDGE: {
    stepId: "SPACES_KNOWLEDGE",
    getNextStepId: (_params, answers) =>
      answers?.knowsSpaces ? "SPACES_SELECTION" : "SOILS_SUMMARY",
    updateAnswersMiddleware: ({ context }, answers) => {
      const knowsSpaces = answers.knowsSpaces;
      if (knowsSpaces) {
        return { knowsSpaces };
      }

      return {
        knowsSpaces,
        ...computeSpacesFromSiteType(context.siteData),
      };
    },
    getDependencyRules(params, newAnswers) {
      const previousAnswerKnowsSpaces = ReadStateHelper.getStepAnswers(
        params.answers,
        "SPACES_KNOWLEDGE",
      )?.knowsSpaces;

      const noChanges = previousAnswerKnowsSpaces === newAnswers.knowsSpaces;

      if (noChanges) {
        return [];
      }

      const dependantSteps: CustomAnswerStepId[] = [
        "SPACES_SELECTION",
        "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
        "SPACES_SURFACE_AREA_DISTRIBUTION",
      ];

      return dependantSteps
        .filter((stepId) => ReadStateHelper.getStep(params.answers, stepId)?.completed)
        .map((stepId) => ({
          stepId: stepId,
          action: "delete",
        }));
    },
    getRecomputedStepAnswers({ answers, context }, triggerPayload) {
      const spaceKnowledge = ReadStateHelper.getStep(answers, "SPACES_KNOWLEDGE");
      if (spaceKnowledge?.completed && spaceKnowledge.payload?.knowsSpaces === false) {
        return {
          knowsSpaces: false,
          ...computeSpacesFromSiteType({
            ...context.siteData,
            surfaceArea:
              triggerPayload?.stepId === "SURFACE_AREA"
                ? triggerPayload.answers.surfaceArea
                : context.siteData.surfaceArea,
          }),
        };
      }
      return spaceKnowledge?.payload;
    },
  } satisfies CustomAnswerStepHandler<"SPACES_KNOWLEDGE">,

  SPACES_SELECTION: {
    stepId: "SPACES_SELECTION",
    getNextStepId: (_params, answers) =>
      (answers?.soils.length ?? 0) === 1
        ? "SOILS_CARBON_STORAGE"
        : "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
    updateAnswersMiddleware: ({ answers }, newAnswers) => {
      if (newAnswers.soils.length !== 1) {
        return { soils: newAnswers.soils };
      }

      const surfaceArea = ReadStateHelper.getStep(answers, "SURFACE_AREA")?.payload?.surfaceArea;
      const distribution = new SurfaceAreaDistribution();
      distribution.addSurface(newAnswers.soils[0]!, surfaceArea ?? 0);

      return { soils: newAnswers.soils, soilsDistribution: distribution.toJSON() };
    },
    getRecomputedStepAnswers({ answers, context }, triggerPayload) {
      const soils = ReadStateHelper.getStep(answers, "SPACES_SELECTION")?.payload?.soils;

      if (soils?.length !== 1) {
        return { soils: soils ?? [] };
      }

      const surfaceArea =
        triggerPayload?.stepId === "SURFACE_AREA"
          ? triggerPayload.answers.surfaceArea
          : context.siteData.surfaceArea;

      const distribution = new SurfaceAreaDistribution();
      distribution.addSurface(soils[0]!, surfaceArea ?? 0);

      return { soils: soils, soilsDistribution: distribution.toJSON() };
    },
    getDependencyRules(params, newAnswers) {
      const previousSoils =
        ReadStateHelper.getStepAnswers(params.answers, "SPACES_SELECTION")?.soils ?? [];

      const newSoils = newAnswers.soils ?? [];

      const noChanges =
        previousSoils.length === newSoils.length &&
        newSoils.every((soil) => previousSoils.includes(soil)) &&
        previousSoils.every((soil) => newSoils.includes(soil));

      if (noChanges) {
        return [];
      }

      if (newSoils.length === 1) {
        const dependantSteps: CustomAnswerStepId[] = [
          "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
          "SPACES_SURFACE_AREA_DISTRIBUTION",
        ];

        return dependantSteps
          .filter((stepId) => ReadStateHelper.getStep(params.answers, stepId)?.completed)
          .map((stepId) => ({
            stepId: stepId,
            action: "delete",
          }));
      }

      const distributionKnowledge = ReadStateHelper.getStep(
        params.answers,
        "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
      );

      if (!distributionKnowledge?.completed) {
        return [];
      }

      if (distributionKnowledge.payload?.knowsSurfaceAreas) {
        return [
          {
            stepId: "SPACES_SURFACE_AREA_DISTRIBUTION",
            action: "invalidate",
          },
        ];
      }
      return [
        {
          stepId: "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
          action: "recompute",
        },
      ];
    },
  } satisfies CustomAnswerStepHandler<"SPACES_SELECTION">,

  SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE: {
    stepId: "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
    getNextStepId: (_params, answers) =>
      answers?.knowsSurfaceAreas ? "SPACES_SURFACE_AREA_DISTRIBUTION" : "SOILS_SUMMARY",
    updateAnswersMiddleware: ({ context }, answers) => {
      const { knowsSurfaceAreas } = answers;
      if (knowsSurfaceAreas || !context.siteData.surfaceArea) {
        return { knowsSurfaceAreas };
      }

      return {
        knowsSurfaceAreas,
        soilsDistribution: computeSoilsDistributionFromSiteType({
          soils: context.siteData.soils,
          surfaceArea: context.siteData.surfaceArea,
        }),
      };
    },
    getDependencyRules(params, newAnswers) {
      const previousAnswerKnowsSpaces = ReadStateHelper.getStepAnswers(
        params.answers,
        "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
      )?.knowsSurfaceAreas;

      const noChanges = previousAnswerKnowsSpaces === newAnswers.knowsSurfaceAreas;

      const distributionCompleted = ReadStateHelper.getStep(
        params.answers,
        "SPACES_SURFACE_AREA_DISTRIBUTION",
      )?.completed;

      if (noChanges || newAnswers.knowsSurfaceAreas || !distributionCompleted) {
        return [];
      }

      return [
        {
          stepId: "SPACES_SURFACE_AREA_DISTRIBUTION",
          action: "delete",
        },
      ];
    },
    getRecomputedStepAnswers({ answers, context }, triggerPayload) {
      const distributionKnowledge = ReadStateHelper.getStep(
        answers,
        "SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE",
      );
      const siteSurfaceArea =
        triggerPayload?.stepId === "SURFACE_AREA"
          ? triggerPayload.answers.surfaceArea
          : context.siteData.surfaceArea;
      if (
        distributionKnowledge?.completed &&
        distributionKnowledge.payload?.knowsSurfaceAreas === false &&
        siteSurfaceArea
      ) {
        return {
          knowsSurfaceAreas: false,
          soilsDistribution: computeSoilsDistributionFromSiteType({
            soils:
              triggerPayload?.stepId === "SPACES_SELECTION"
                ? triggerPayload.answers.soils
                : context.siteData.soils,
            surfaceArea: siteSurfaceArea,
          }),
        };
      }
      return distributionKnowledge?.payload;
    },
  } satisfies CustomAnswerStepHandler<"SPACES_SURFACE_AREAS_DISTRIBUTION_KNOWLEDGE">,

  SPACES_SURFACE_AREA_DISTRIBUTION: {
    stepId: "SPACES_SURFACE_AREA_DISTRIBUTION",
    getNextStepId: () => "SOILS_SUMMARY",
  } satisfies CustomAnswerStepHandler<"SPACES_SURFACE_AREA_DISTRIBUTION">,
};
