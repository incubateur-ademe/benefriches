import { REFERENCE_DATA } from "@benefriches/reference-data";

import type { TExpense } from "../../financial";
import { roundEstimatedValue } from "../../services/round-numbers/roundEstimatedValue";

export type RecurringExpensePurpose = "rent" | "maintenance" | "taxes" | "other";

// todo: rename to YearlyExpense
export type RecurringExpense = TExpense<RecurringExpensePurpose>;

// All data from Comité de régulation de l'énergie 2026
const PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC_PER_YEAR = {
  rent: REFERENCE_DATA.COUT_DEXPLOITATION_CENTRALE_PV_LOYER_EUR_PAR_KWC.value,
  maintenance: REFERENCE_DATA.COUT_DEXPLOITATION_CENTRALE_PV_ENTRETIEN_EUR_PAR_KWC.value,
  taxes: REFERENCE_DATA.COUT_DEXPLOITATION_CENTRALE_PV_IMPOTS_ET_TAXES_EUR_PAR_KWC.value,
};

const computeDefaultPhotovoltaicYearlyRentAmount = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc * PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC_PER_YEAR.rent,
  );
};

const computeDefaultPhotovoltaicYearlyMaintenanceAmount = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc *
      PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC_PER_YEAR.maintenance,
  );
};

const computeDefaultPhotovoltaicYearlyTaxesAmount = (electricalPowerKWc: number) => {
  return roundEstimatedValue(
    electricalPowerKWc * PHOTOVOLTAIC_POWER_PLANT_ECONOMICAL_RATIO_EURO_PER_KWC_PER_YEAR.taxes,
  );
};

export const computePhotovoltaicPowerStationYearlyExpensesFromElectricalPower = (
  electricalPowerKWc: number,
) => {
  return {
    rent: computeDefaultPhotovoltaicYearlyRentAmount(electricalPowerKWc),
    maintenance: computeDefaultPhotovoltaicYearlyMaintenanceAmount(electricalPowerKWc),
    taxes: computeDefaultPhotovoltaicYearlyTaxesAmount(electricalPowerKWc),
    other: 0,
  };
};
