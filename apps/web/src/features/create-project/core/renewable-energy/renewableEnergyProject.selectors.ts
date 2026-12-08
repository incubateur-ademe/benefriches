import { createRenewableEnergyFormSelectors } from "./renewableEnergyForm.selectors";

// Single creation-side instantiation of the shared PV selector factory (ADR-0006 follow-up):
// mirrors `creationProjectFormSelectors` in `urban-project/urbanProject.selectors.ts`. Individual
// selectors are re-exported by name below so the existing per-step container imports keep working
// without having to be rewired through a context/provider (a separate follow-up task).
export const creationRenewableEnergyFormSelectors =
  createRenewableEnergyFormSelectors("projectCreation");

export const {
  selectPhotovoltaicPowerStationInstallationExpensesInitialValues,
  selectPVReinstatementExpensesViewData,
  selectPhotovoltaicPowerStationYearlyExpensesInitialValues,
  selectPhotovoltaicPowerViewData,
  selectPhotovoltaicSurfaceViewData,
  selectPhotovoltaicPowerStationFinancialAssistanceRevenueInitialValues,
  selectPVYearlyProjectedRevenueViewData,
  selectPVScheduleProjectionViewData,
  selectSoilsDecontaminationViewData,
  selectPVClimateAndBiodiversityImpactNoticeViewData,
  selectPVNonSuitableSoilsNoticeViewData,
  selectPVSoilsSummaryViewData,
  selectPVOperatorViewData,
  selectPVDeveloperViewData,
} = creationRenewableEnergyFormSelectors;
