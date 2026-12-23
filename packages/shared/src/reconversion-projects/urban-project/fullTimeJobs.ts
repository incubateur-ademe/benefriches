import { typedFromEntries, typedObjectEntries } from "../../object-entries";
import { roundTo1Digit, sumObjectValues } from "../../services";
import type { BuildingsUseDistribution } from "./uses/urbanProjectUse";

export const JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER: BuildingsUseDistribution = {
  RESIDENTIAL: undefined,
  LOCAL_STORE: 23,
  LOCAL_SERVICES: 20,
  ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES: 70,
  PUBLIC_FACILITIES: 20,
  OFFICES: 15,
  MULTI_STORY_PARKING: 0,
  OTHER_BUILDING: 20,
  // Educational facilities
  KINDERGARTEN_OR_PRIMARY_SCHOOL: 130,
  SECONDARY_SCHOOL: 130,
  OTHER_EDUCATIONAL_FACILITY: 130,
  // Health facilities
  LOCAL_HEALTH_SERVICE: 25,
  HOSPITAL: 30,
  MEDICAL_SOCIAL_FACILITY: 72,
};

export const JOBS_RATIO_PER_BUILDING_USAGE: BuildingsUseDistribution = {
  OTHER_CULTURAL_PLACE: 6,
  SPORTS_FACILITIES: 6,
  // Leisure and culture facilities
  CINEMA: 6,
  MUSEUM: 6,
  THEATER: 6,
  RECREATIONAL_FACILITY: 6,
};

export const computeDefaultOperationsFullTimeJobsFromBuildingsAreaDistribution = (
  buildingsFloorAreaDistribution: BuildingsUseDistribution,
) => {
  const fullTimeJobsByUsage = typedFromEntries(
    typedObjectEntries(buildingsFloorAreaDistribution).map(([surfaceName, surfaceArea]) => {
      const squareMetersPerWorker = JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER[surfaceName];
      if (squareMetersPerWorker && surfaceArea) {
        return [surfaceName, roundTo1Digit(surfaceArea / squareMetersPerWorker)];
      }
      if (JOBS_RATIO_PER_BUILDING_USAGE[surfaceName]) {
        return [surfaceName, JOBS_RATIO_PER_BUILDING_USAGE[surfaceName]];
      }
      return [surfaceName, undefined];
    }),
  );
  const total = roundTo1Digit(sumObjectValues(fullTimeJobsByUsage));
  if (total === 0) {
    return undefined;
  }
  return { total, fullTimeJobsByUsage };
};
