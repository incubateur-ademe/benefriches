import { createSelector } from "@reduxjs/toolkit";
import type { Selector } from "@reduxjs/toolkit";
import type { TExpense } from "shared";

import type { RootState } from "@/app/store/store";
import type { RenewableEnergyStepsState } from "@/features/create-project/core/renewable-energy/step-handlers/stepHandler.type";

import { ReadStateHelper } from "../../../helpers/readState";

const getExpenseAmountByPurpose = <TExpenses extends TExpense<string>[]>(
  expenses: TExpenses,
  purpose: TExpenses[number]["purpose"],
): number | undefined => {
  return expenses.find((expense) => expense.purpose === purpose)?.amount;
};

type PhotovoltaicPowerStationYearlyExpensesInitialValues = {
  suggestedValues:
    | {
        rent: number | undefined;
        maintenance: number | undefined;
        taxes: number | undefined;
        other: number | undefined;
      }
    | undefined;
  currentValues:
    | {
        rent: number | undefined;
        maintenance: number | undefined;
        taxes: number | undefined;
        other: number | undefined;
      }
    | undefined;
};
export const createSelectPhotovoltaicPowerStationYearlyExpensesInitialValues = (
  selectSteps: Selector<RootState, RenewableEnergyStepsState>,
) =>
  createSelector([selectSteps], (steps): PhotovoltaicPowerStationYearlyExpensesInitialValues => {
    const yearlyProjectedExpenses = ReadStateHelper.getStepAnswers(
      steps,
      "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
    )?.yearlyProjectedExpenses;
    const suggestedValues = ReadStateHelper.getDefaultAnswers(
      steps,
      "RENEWABLE_ENERGY_EXPENSES_PROJECTED_YEARLY_EXPENSES",
    )?.yearlyProjectedExpenses;

    return {
      suggestedValues: suggestedValues
        ? {
            rent: getExpenseAmountByPurpose(suggestedValues, "rent"),
            taxes: getExpenseAmountByPurpose(suggestedValues, "taxes"),
            maintenance: getExpenseAmountByPurpose(suggestedValues, "maintenance"),
            other: getExpenseAmountByPurpose(suggestedValues, "other"),
          }
        : undefined,
      currentValues: yearlyProjectedExpenses
        ? {
            rent: getExpenseAmountByPurpose(yearlyProjectedExpenses, "rent"),
            taxes: getExpenseAmountByPurpose(yearlyProjectedExpenses, "taxes"),
            maintenance: getExpenseAmountByPurpose(yearlyProjectedExpenses, "maintenance"),
            other: getExpenseAmountByPurpose(yearlyProjectedExpenses, "other"),
          }
        : undefined,
    };
  });
