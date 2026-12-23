import { REFERENCE_DATA } from "@benefriches/reference-data";

import type { TRevenue } from "../../financial";
import { roundEstimatedValue } from "../../services/round-numbers/roundEstimatedValue";

export type RecurringRevenue = TRevenue<"operations" | "other" | "rent">;

// All data from Comité de régulation de l'énergie 2026
export const computeDefaultPhotovoltaicYearlyRecurringRevenueAmount = (
  expectedProductionMWh: number,
) => {
  return roundEstimatedValue(
    expectedProductionMWh * REFERENCE_DATA.REVENUS_DEXPLOITATION_CENTRALE_PV_EUR_PAR_MWH.value,
  );
};
