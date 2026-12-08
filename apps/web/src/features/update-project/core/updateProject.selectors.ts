import { createSelector } from "@reduxjs/toolkit";

import type { RootState } from "@/app/store/store";
import { createRenewableEnergyFormSelectors } from "@/features/create-project/core/renewable-energy/renewableEnergyForm.selectors";
import { createUrbanProjectFormSelectors } from "@/features/create-project/core/urban-project/urbanProjectForm.selectors";

export const updateUrbanProjectFormSelectors = createUrbanProjectFormSelectors("projectUpdate");

const { selectSiteAddress, selectSiteSoilsDistribution, selectProjectSoilsDistributionByType } =
  updateUrbanProjectFormSelectors;

export { selectSiteAddress, selectSiteSoilsDistribution, selectProjectSoilsDistributionByType };

export const selectUrbanProjectCurrentStep = createSelector(
  [(state: RootState) => state.projectUpdate.urbanProject.form],
  (form) => form.currentStep,
);

// Update-side instantiation of the shared PV selector factory (ticket 10b): one definition
// (`createRenewableEnergyFormSelectors`) serves both `state.projectCreation` and
// `state.projectUpdate` — see `renewableEnergyProject.selectors.ts` for the create-side instance.
export const updateRenewableEnergyFormSelectors =
  createRenewableEnergyFormSelectors("projectUpdate");

export const {
  selectCurrentStep,
  selectIsFormStatusValid,
  selectPhotovoltaicPowerPlantUpdateStepperDataView,
  selectPhotovoltaicStepsGroupedBySections,
  selectPhotovoltaicPowerViewData,
  selectPhotovoltaicSurfaceViewData,
  selectPhotovoltaicPowerStationInstallationExpensesInitialValues,
  selectPhotovoltaicPowerStationYearlyExpensesInitialValues,
  selectPhotovoltaicPowerStationFinancialAssistanceRevenueInitialValues,
} = updateRenewableEnergyFormSelectors;
