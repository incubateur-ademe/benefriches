import { REFERENCE_DATA } from "@benefriches/reference-data";

import { roundToInteger } from "../../../../services";

// Représente les dépenses de contruction de VRD dans le cas d'une comparaison projet sur friche par rapport à une extension urbaine
export const computeAvoidedRoadsAndUtilitiesConstructionExpensesWithFriche = (
  surfaceArea: number,
): number => {
  return roundToInteger(
    REFERENCE_DATA.INVESTISSEMENT_VRD_EXTENSION_URBAINE_EUR_PAR_HA.value * (surfaceArea / 10000),
  );
};
