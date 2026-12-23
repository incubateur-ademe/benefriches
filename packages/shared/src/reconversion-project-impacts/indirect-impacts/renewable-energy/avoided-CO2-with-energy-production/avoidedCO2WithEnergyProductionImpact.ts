import { REFERENCE_DATA } from "@benefriches/reference-data";

type AvoidedCO2WithEnergyProductionImpactInput = {
  forecastAnnualEnergyProductionMWh: number;
};

const GRAMS_TO_TONS_RATIO = 0.000001;

export const computeAvoidedCO2TonsWithEnergyProductionImpact = (
  input: AvoidedCO2WithEnergyProductionImpactInput,
): number => {
  const forecastAnnualEnergyProductionKWh = input.forecastAnnualEnergyProductionMWh * 1000;

  const resultInGrams =
    forecastAnnualEnergyProductionKWh *
    (REFERENCE_DATA.CONTENU_CO2EQ_PHOTOVOLTAIQUE_GCO2_PAR_KWH.value -
      REFERENCE_DATA.CONTENU_CO2EQ_MIX_MOYEN_FRANCE_GCO2_PAR_KWH.value);

  return resultInGrams * GRAMS_TO_TONS_RATIO;
};
