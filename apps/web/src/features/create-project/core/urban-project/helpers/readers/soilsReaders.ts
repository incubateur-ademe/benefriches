import { getProjectSoilDistributionByType, typedObjectEntries } from "shared";
import type { SiteNature } from "shared";

import { ReadStateHelper } from "@/shared/core/wizard-form/helpers/readState";

import type { UrbanProjectStepsState } from "../../urbanProject.state";

type Steps = UrbanProjectStepsState;

export function getProjectSoilDistribution(steps: Steps) {
  const publicGreenSpacesSoilsDistribution = ReadStateHelper.getStepAnswers(
    steps,
    "URBAN_PROJECT_PUBLIC_GREEN_SPACES_SOILS_DISTRIBUTION",
  )?.publicGreenSpacesSoilsDistribution;

  const spacesSurfaceAreaDistribution = ReadStateHelper.getStepAnswers(
    steps,
    "URBAN_PROJECT_SPACES_SURFACE_AREA",
  )?.spacesSurfaceAreaDistribution;

  return [
    ...typedObjectEntries(publicGreenSpacesSoilsDistribution ?? {})
      .filter(([, surfaceArea]) => surfaceArea)
      .map(([soilType, surfaceArea = 0]) => ({
        surfaceArea,
        soilType,
        spaceCategory: "PUBLIC_GREEN_SPACE" as const,
      })),
    ...typedObjectEntries(spacesSurfaceAreaDistribution ?? {})
      .filter(([, surfaceArea]) => surfaceArea)
      .map(([soilType, surfaceArea = 0]) => ({
        surfaceArea,
        soilType,
      })),
  ];
}

export function getProjectSoilDistributionBySoilType(steps: Steps) {
  return getProjectSoilDistributionByType(getProjectSoilDistribution(steps));
}

export function willInvolveReinstatementOnFriche(
  steps: Steps,
  siteNature: SiteNature | undefined,
): boolean {
  const involvesReinstatement = ReadStateHelper.getStepAnswers(
    steps,
    "URBAN_PROJECT_INVOLVES_REINSTATEMENT",
  )?.involvesReinstatement;

  return involvesReinstatementOnFriche(involvesReinstatement, siteNature);
}

export function involvesReinstatementOnFriche(
  involvesReinstatement: boolean | undefined,
  siteNature: SiteNature | undefined,
): boolean {
  return involvesReinstatement !== false && siteNature === "FRICHE";
}
