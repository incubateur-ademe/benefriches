import { REFERENCE_DATA as rd } from "@benefriches/reference-data";

import { typedFromEntries, typedObjectEntries } from "../../object-entries";
import { roundTo1Digit, sumObjectValues } from "../../services";
import type { BuildingsUseDistribution } from "./uses/urbanProjectUse";

export const JOBS_RATIO_PER_BUILDING_USAGE_SQUARE_METER: BuildingsUseDistribution = {
  RESIDENTIAL: undefined,
  LOCAL_STORE: rd.SURFACE_POUR_UN_EMPLOYE_COMMERCES_M2.value,
  LOCAL_SERVICES: rd.SURFACE_POUR_UN_EMPLOYE_AUTRES_EQUIPEMENTS_HORS_PARKING_SILO_M2.value,
  ARTISANAL_OR_INDUSTRIAL_OR_SHIPPING_PREMISES:
    rd.SURFACE_POUR_UN_EMPLOYE_LOCAUX_ARTISANAUX_INDUSTRIELS_M2.value,
  PUBLIC_FACILITIES: rd.SURFACE_POUR_UN_EMPLOYE_AUTRES_EQUIPEMENTS_HORS_PARKING_SILO_M2.value,
  OFFICES: rd.SURFACE_POUR_UN_EMPLOYE_BUREAUX_M2.value,
  MULTI_STORY_PARKING: rd.SURFACE_POUR_UN_EMPLOYE_PARKING_SILO_M2.value,
  OTHER_BUILDING: rd.SURFACE_POUR_UN_EMPLOYE_AUTRES_EQUIPEMENTS_HORS_PARKING_SILO_M2.value,
  // Educational facilities
  KINDERGARTEN_OR_PRIMARY_SCHOOL: rd.SURFACE_POUR_UN_EMPLOYE_ETABLISSEMENTS_EDUCATIFS_M2.value,
  SECONDARY_SCHOOL: rd.SURFACE_POUR_UN_EMPLOYE_ETABLISSEMENTS_EDUCATIFS_M2.value,
  OTHER_EDUCATIONAL_FACILITY: rd.SURFACE_POUR_UN_EMPLOYE_ETABLISSEMENTS_EDUCATIFS_M2.value,
  // Health facilities
  LOCAL_HEALTH_SERVICE: rd.SURFACE_POUR_UN_EMPLOYE_SERVICES_DE_SANTE_DE_PROXIMITE_M2.value,
  HOSPITAL: rd.SURFACE_POUR_UN_EMPLOYE_ETABLISSEMENT_HOSPITALIER_M2.value,
  MEDICAL_SOCIAL_FACILITY: rd.SURFACE_POUR_UN_EMPLOYE_ETABLISSEMENT_MEDICOSOCIAL_M2.value,
};

export const JOBS_RATIO_PER_BUILDING_USAGE: BuildingsUseDistribution = {
  OTHER_CULTURAL_PLACE: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
  SPORTS_FACILITIES: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
  // Leisure and culture facilities
  CINEMA: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
  MUSEUM: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
  THEATER: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
  RECREATIONAL_FACILITY: rd.EMPLOYE_PAR_ETABLISSEMENT_LOISIRS_SPORTS_ET_CULTURE.value,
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
