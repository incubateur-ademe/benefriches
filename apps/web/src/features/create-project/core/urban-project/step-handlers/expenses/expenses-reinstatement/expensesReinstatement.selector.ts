import { createSelector } from "@reduxjs/toolkit";
import type { Selector } from "@reduxjs/toolkit";
import { type ReinstatementExpensePurpose, type SoilsDistribution } from "shared";

import type { RootState } from "@/app/store/store";
import type { UrbanProjectStepsState } from "@/features/create-project/core/urban-project/urbanProject.state";
import { ReadStateHelper } from "@/shared/core/wizard-form/helpers/readState";

type ReinstatementExpensesViewData = {
  reinstatementExpenses: { amount: number; purpose: ReinstatementExpensePurpose }[] | undefined;
  defaultValues: { amount: number; purpose: ReinstatementExpensePurpose }[] | undefined;
  decontaminatedSurfaceArea: number | undefined;
  siteSoilsDistribution: SoilsDistribution;
};

export const createSelectReinstatementExpensesViewData = (
  selectStepState: Selector<RootState, UrbanProjectStepsState>,
  selectSiteSoilsDistribution: Selector<RootState, SoilsDistribution>,
) =>
  createSelector(
    [selectStepState, selectSiteSoilsDistribution],
    (steps, siteSoilsDistribution): ReinstatementExpensesViewData => ({
      reinstatementExpenses: ReadStateHelper.getStepAnswers(
        steps,
        "URBAN_PROJECT_EXPENSES_REINSTATEMENT",
      )?.reinstatementExpenses,
      defaultValues: ReadStateHelper.getDefaultAnswers(
        steps,
        "URBAN_PROJECT_EXPENSES_REINSTATEMENT",
      )?.reinstatementExpenses,
      decontaminatedSurfaceArea: ReadStateHelper.getStepAnswers(
        steps,
        "URBAN_PROJECT_SOILS_DECONTAMINATION",
      )?.decontaminatedSurfaceArea,
      siteSoilsDistribution,
    }),
  );
