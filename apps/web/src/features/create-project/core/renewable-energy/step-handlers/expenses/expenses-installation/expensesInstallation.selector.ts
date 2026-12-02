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

type PhotovoltaicPowerStationInstallationExpensesDataView = {
  installationExpenses:
    | {
        worksAmount: number | undefined;
        technicalStudyAmount: number | undefined;
        otherAmount: number | undefined;
      }
    | undefined;
  defaultValues:
    | {
        worksAmount: number | undefined;
        technicalStudyAmount: number | undefined;
        otherAmount: number | undefined;
      }
    | undefined;
};
export const createSelectPhotovoltaicPowerStationInstallationExpensesInitialValues = (
  selectSteps: Selector<RootState, RenewableEnergyStepsState>,
) =>
  createSelector(selectSteps, (steps): PhotovoltaicPowerStationInstallationExpensesDataView => {
    const installationExpenses = ReadStateHelper.getStepAnswers(
      steps,
      "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
    )?.photovoltaicPanelsInstallationExpenses;

    const defaultValues = ReadStateHelper.getDefaultAnswers(
      steps,
      "RENEWABLE_ENERGY_EXPENSES_PHOTOVOLTAIC_PANELS_INSTALLATION",
    )?.photovoltaicPanelsInstallationExpenses;

    return {
      installationExpenses: installationExpenses
        ? {
            worksAmount: getExpenseAmountByPurpose(installationExpenses, "installation_works"),
            technicalStudyAmount: getExpenseAmountByPurpose(
              installationExpenses,
              "technical_studies",
            ),
            otherAmount: getExpenseAmountByPurpose(installationExpenses, "other"),
          }
        : undefined,
      defaultValues: defaultValues
        ? {
            worksAmount: getExpenseAmountByPurpose(defaultValues, "installation_works"),
            technicalStudyAmount: getExpenseAmountByPurpose(defaultValues, "technical_studies"),
            otherAmount: getExpenseAmountByPurpose(defaultValues, "other"),
          }
        : undefined,
    };
  });
