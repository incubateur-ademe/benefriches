import { createSelector } from "@reduxjs/toolkit";
import type { Selector } from "@reduxjs/toolkit";

import type { RootState } from "@/app/store/store";
import type { RenewableEnergyStepsState } from "@/features/create-project/core/renewable-energy/step-handlers/stepHandler.type";

import { ReadStateHelper } from "../../../helpers/readState";

const createSelectPhotovoltaicPowerStationYearlyRevenueValues = (
  selectSteps: Selector<RootState, RenewableEnergyStepsState>,
) =>
  createSelector(selectSteps, (steps) => {
    const yearlyProjectedRevenues = ReadStateHelper.getStepAnswers(
      steps,
      "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
    )?.yearlyProjectedRevenues;
    const suggestedValues = ReadStateHelper.getDefaultAnswers(
      steps,
      "RENEWABLE_ENERGY_REVENUE_PROJECTED_YEARLY_REVENUE",
    )?.yearlyProjectedRevenues;

    return {
      suggestedValues: suggestedValues
        ? {
            operations: suggestedValues?.find((item) => item.source === "operations")?.amount,
            other: suggestedValues?.find((item) => item.source === "other")?.amount,
          }
        : undefined,
      currentValues: yearlyProjectedRevenues
        ? {
            operations: suggestedValues?.find((item) => item.source === "operations")?.amount,
            other: suggestedValues?.find((item) => item.source === "other")?.amount,
          }
        : undefined,
    };
  });

type PVYearlyProjectedRevenueViewData = ReturnType<
  ReturnType<typeof createSelectPhotovoltaicPowerStationYearlyRevenueValues>
>;

export const createSelectPVYearlyProjectedRevenueViewData = (
  selectSteps: Selector<RootState, RenewableEnergyStepsState>,
) => {
  const selectPhotovoltaicPowerStationYearlyRevenueValues =
    createSelectPhotovoltaicPowerStationYearlyRevenueValues(selectSteps);

  return createSelector(
    [selectPhotovoltaicPowerStationYearlyRevenueValues],
    ({ suggestedValues, currentValues }): PVYearlyProjectedRevenueViewData => ({
      suggestedValues,
      currentValues,
    }),
  );
};
