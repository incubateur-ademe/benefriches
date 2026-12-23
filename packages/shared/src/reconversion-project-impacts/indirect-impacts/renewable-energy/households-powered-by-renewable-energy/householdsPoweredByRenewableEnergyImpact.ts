import { REFERENCE_DATA } from "@benefriches/reference-data";

import { roundToInteger } from "../../../../services";

type HouseholdsPoweredByRenewableEnergyImpactInput = {
  forecastRenewableEnergyAnnualProductionMWh: number;
};

const MWH_TO_KWH_RATIO = 1000;

export const computeHouseholdsPoweredByRenewableEnergyImpact = (
  input: HouseholdsPoweredByRenewableEnergyImpactInput,
) => {
  const forecastRenewableEnergyAnnualProductionKWh =
    input.forecastRenewableEnergyAnnualProductionMWh * MWH_TO_KWH_RATIO;
  return roundToInteger(
    forecastRenewableEnergyAnnualProductionKWh /
      REFERENCE_DATA.CONSOMMATION_ANNUELLE_MOYEN_DUN_FOYER_KWH.value,
  );
};
