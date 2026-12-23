import { REFERENCE_DATA } from "@benefriches/reference-data";

import type { SumOnEvolutionPeriodService } from "../../../../sum-on-evolution-period/SumOnEvolutionPeriodService";

export const computeFricheYearlyRoadsAndUtilitiesMaintenanceExpenses = (surfaceArea: number) => {
  return (surfaceArea / 10000) * REFERENCE_DATA.ENTRETIEN_DES_VRD_FRICHE_EUR_PAR_HA_PAR_AN.value;
};

type Props = {
  isFriche: boolean;
  surfaceArea: number;
  sumOnEvolutionPeriodService: SumOnEvolutionPeriodService;
};
export const computeFricheRoadsAndUtilitiesExpensesImpacts = ({
  isFriche,
  surfaceArea,
  sumOnEvolutionPeriodService,
}: Props): number | undefined => {
  if (isFriche) {
    const yearlyMaintenanceAmount =
      computeFricheYearlyRoadsAndUtilitiesMaintenanceExpenses(surfaceArea);
    return sumOnEvolutionPeriodService.sumWithDiscountFactor(-1 * yearlyMaintenanceAmount, {
      startYearIndex: 1,
    });
  }
  return undefined;
};

export const computeAvoidedWithFricheYearlyRoadsAndUtilitiesMaintenanceExpenses = (
  surfaceArea: number,
) => {
  return (
    (surfaceArea / 10000) *
    REFERENCE_DATA.ENTRETIEN_DES_VRD_EXTENSION_URBAINE_EUR_PAR_HA_PAR_AN.value
  );
};
