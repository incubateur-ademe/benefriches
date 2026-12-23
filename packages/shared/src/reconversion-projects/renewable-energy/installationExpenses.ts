import { REFERENCE_DATA } from "@benefriches/reference-data";

import type { TExpense } from "../../financial";
import { roundEstimatedValue } from "../../services/round-numbers/roundEstimatedValue";

export type PhotovoltaicInstallationExpense = TExpense<
  "technical_studies" | "installation_works" | "other"
>;

// All data from Comité de régulation de l'énergie 2026
export const PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC = {
  works: REFERENCE_DATA.COUT_DINSTALLATION_CENTRALE_PV_TRAVAUX_EUR_PAR_M2.value,
  technicalStudyAmount: REFERENCE_DATA.COUT_DINSTALLATION_CENTRALE_PV_ETUDES_EUR_PAR_M2.value,
  other: REFERENCE_DATA.COUT_DINSTALLATION_CENTRALE_PV_AUTRE_EUR_PAR_M2.value,
};

const computeDefaultPhotovoltaicWorksAmountExpenses = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc * PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC.works,
  );
};

const computeDefaultPhotovoltaicTechnicalStudiesAmountExpenses = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc *
      PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC.technicalStudyAmount,
  );
};

const computeDefaultPhotovoltaicOtherAmountExpenses = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc * PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC.other,
  );
};

export const computePhotovoltaicPowerStationInstallationExpensesFromElectricalPower = (
  electricalPowerKWc: number,
) => {
  return {
    works: computeDefaultPhotovoltaicWorksAmountExpenses(electricalPowerKWc),
    technicalStudy: computeDefaultPhotovoltaicTechnicalStudiesAmountExpenses(electricalPowerKWc),
    other: computeDefaultPhotovoltaicOtherAmountExpenses(electricalPowerKWc),
  };
};
