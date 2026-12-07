import { createSelector } from "@reduxjs/toolkit";
import { sumListWithKey, sumObjectValues } from "shared";

import type { RootState } from "@/app/store/store";
import { createWizardFormSelectors } from "@/features/create-project/core/project-form/projectForm.selectors";
import {
  buildUrbanProjectStepGroupsFromSequence,
  STEP_GROUP_LABELS,
  STEP_TO_GROUP_MAPPING,
} from "@/features/create-project/core/urban-project/stepperConfig";
import { ReadStateHelper } from "@/shared/core/wizard-form/helpers/readState";

import { getProjectSummary } from "./helpers/projectSummary";
import {
  getProjectSoilDistribution,
  getProjectSoilDistributionBySoilType,
} from "./helpers/readers/soilsReaders";
import { createSelectBuildingsDemolitionInfoViewData } from "./step-handlers/buildings/buildings-demolition-info/buildingsDemolitionInfo.selector";
import { createSelectBuildingsFootprintToReuseViewData } from "./step-handlers/buildings/buildings-footprint-to-reuse/buildingsFootprintToReuse.selector";
import { createSelectBuildingsNewConstructionInfoViewData } from "./step-handlers/buildings/buildings-new-construction-info/buildingsNewConstructionInfo.selector";
import { createSelectBuildingsNewConstructionIntroductionViewData } from "./step-handlers/buildings/buildings-new-construction-introduction/buildingsNewConstructionIntroduction.selector";
import { createSelectUsesFloorSurfaceAreaViewData } from "./step-handlers/buildings/buildings-uses-floor-surface-area/buildingsUsesFloorSurfaceArea.selector";
import { createSelectExistingBuildingsUsesFloorSurfaceAreaViewData } from "./step-handlers/buildings/existing-buildings-uses-floor-surface-area/existingBuildingsUsesFloorSurfaceArea.selector";
import { createSelectNewBuildingsUsesFloorSurfaceAreaViewData } from "./step-handlers/buildings/new-buildings-uses-floor-surface-area/newBuildingsUsesFloorSurfaceArea.selector";
import { createSelectExpensesBuildingsConstructionAndRehabilitationViewData } from "./step-handlers/expenses/expenses-buildings-construction-and-rehabilitation/expensesBuildingsConstructionAndRehabilitation.selector";
import { createSelectReinstatementExpensesViewData } from "./step-handlers/expenses/expenses-reinstatement/expensesReinstatement.selector";
import { createSelectSiteResaleRevenueViewData } from "./step-handlers/revenues/revenue-expected-site-resale/revenueExpectedSiteResale.selector";
import { createSelectScheduleProjectionViewData } from "./step-handlers/schedule/schedule-projection/scheduleProjection.selector";
import { createSelectSoilsCarbonStorageDifference } from "./step-handlers/soils/soils-carbon-summary/soilsCarbonSummary.selector";
import { createSelectSoilsDecontaminationViewData } from "./step-handlers/soils/soils-decontamination/soilsDecontamination.selector";
import { createSelectSoilsSummaryViewData } from "./step-handlers/soils/soils-summary/soilsSummary.selector";
import { createSelectPublicGreenSpacesIntroductionViewData } from "./step-handlers/spaces/public-green-spaces-introduction/publicGreenSpacesIntroduction.selector";
import { createSelectPublicGreenSpacesSoilsDistributionViewData } from "./step-handlers/spaces/public-green-spaces-soils-distribution/publicGreenSpacesSoilsDistribution.selector";
import { createSelectSpacesSelectionViewData } from "./step-handlers/spaces/spaces-selection/spacesSelection.selector";
import { createSelectSpacesSurfaceAreaViewData } from "./step-handlers/spaces/spaces-surface-area/spacesSurfaceArea.selector";
import { createSelectBuildingsDeveloperViewData } from "./step-handlers/stakeholders/stakeholders-buildings-developer/stakeholdersBuildingsDeveloper.selector";
import { createSelectProjectDeveloperViewData } from "./step-handlers/stakeholders/stakeholders-project-developer/stakeholdersProjectDeveloper.selector";
import { createSelectReinstatementContractOwnerViewData } from "./step-handlers/stakeholders/stakeholders-reinstatement-contract-owner/stakeholdersReinstatementContractOwner.selector";
import {
  createSelectUrbanProjectAvailableLocalAuthoritiesStakeholders,
  createSelectUrbanProjectAvailableStakeholders,
} from "./step-handlers/stakeholders/stakeholders.selector";
import { createSelectUrbanProjectSummaryViewData } from "./step-handlers/summary/final-summary/finalSummary.selector";
import { createSelectPublicGreenSpacesSurfaceAreaViewData } from "./step-handlers/uses/public-green-spaces-surface-area/publicGreenSpacesSurfaceArea.selector";
import type { AnswerStepId, UrbanProjectCreationStep } from "./urbanProjectSteps";
import { answersByStepSchemas, isAnswersStep, isSummaryStep } from "./urbanProjectSteps";

export const createUrbanProjectFormSelectors = (
  entityName: "projectCreation" | "projectUpdate",
) => {
  const selectors = createWizardFormSelectors(entityName);
  const selectSelf = (state: RootState) => state[entityName];

  const selectStepState = createSelector(selectSelf, (state) => state.urbanProject.form.steps);

  const selectProjectSoilsDistributionByType = createSelector(selectStepState, (state) =>
    getProjectSoilDistributionBySoilType(state),
  );

  const selectProjectSoilsDistribution = createSelector(selectStepState, (state) =>
    getProjectSoilDistribution(state),
  );

  const selectStepValues = <T extends AnswerStepId>(stepId: T) =>
    createSelector([selectStepState], (steps) => {
      return ReadStateHelper.getStep(steps, stepId);
    });

  const selectStepAnswers = <T extends AnswerStepId>(stepId: T) =>
    createSelector([selectStepState], (steps) => {
      if (!isAnswersStep(stepId)) {
        return undefined;
      }
      return (
        ReadStateHelper.getStepAnswers(steps, stepId) ??
        ReadStateHelper.getDefaultAnswers(steps, stepId)
      );
    });

  const selectSoilsCarbonStorageDifference =
    createSelectSoilsCarbonStorageDifference(selectStepState);

  const selectProjectStepsSequence = createSelector(
    selectSelf,
    (state) => state.urbanProject.form.stepsSequence,
  );

  const selectProjectPhase = createSelector(selectSelf, (state) => {
    if ("useCaseSelection" in state) {
      return state.useCaseSelection.projectPhase;
    }
    if ("projectData" in state) {
      return state.projectData.projectPhase;
    }
    return undefined;
  });

  const selectProjectSummary = createSelector(
    [
      selectStepState,
      selectProjectStepsSequence,
      selectProjectPhase,
      selectProjectSoilsDistribution,
    ],
    getProjectSummary,
  );

  const selectProjectStepsSequenceWithStatus = createSelector(
    [selectProjectStepsSequence, selectStepState],
    (stepsSequence, stepsState): { isCompleted: boolean; stepId: UrbanProjectCreationStep }[] =>
      stepsSequence.map((stepId) => {
        if (isAnswersStep(stepId)) {
          const isCompleted = stepsState[stepId]?.completed ?? false;
          const isAnswerValid = answersByStepSchemas[stepId].safeParse(
            stepsState[stepId]?.payload,
          ).success;
          return {
            stepId,
            isCompleted: isCompleted && isAnswerValid,
          };
        }
        return {
          stepId,
          isCompleted: stepsState[stepId]?.completed ?? false,
        };
      }),
  );

  const selectStepsGroupedBySections = createSelector(
    [selectProjectStepsSequenceWithStatus],
    (selectProjectStepsSequenceWithStatus) =>
      buildUrbanProjectStepGroupsFromSequence(selectProjectStepsSequenceWithStatus),
  );

  const selectIsFormStatusValid = createSelector(
    [selectProjectStepsSequenceWithStatus],
    (stepsSequenceWithStatus) => {
      return stepsSequenceWithStatus.every(({ stepId, isCompleted }) =>
        isAnswersStep(stepId) ? isCompleted : true,
      );
    },
  );

  const selectNextEmptyStep = createSelector(
    [selectProjectStepsSequenceWithStatus],
    (stepsSequenceWithStatus) =>
      stepsSequenceWithStatus.find(
        ({ isCompleted, stepId }) =>
          (isAnswersStep(stepId) || isSummaryStep(stepId)) && !isCompleted,
      )?.stepId,
  );

  const selectUrbanProjectAvailableStakeholders = createSelectUrbanProjectAvailableStakeholders(
    selectStepState,
    selectors.selectProjectAvailableStakeholders,
  );

  const selectUrbanProjectAvailableLocalAuthoritiesStakeholders =
    createSelectUrbanProjectAvailableLocalAuthoritiesStakeholders(
      selectStepState,
      selectors.selectAvailableLocalAuthoritiesStakeholders,
    );

  const selectPendingStepCompletion = createSelector(
    [selectSelf],
    (state) => state.urbanProject.form.pendingStepCompletion,
  );

  const selectSaveState = createSelector(
    [selectSelf],
    (state) => state.urbanProject.form.saveState,
  );

  const selectPublicGreenSpacesSurfaceAreaViewData =
    createSelectPublicGreenSpacesSurfaceAreaViewData(
      selectStepState,
      selectors.selectSiteSurfaceArea,
    );

  const selectUsesFloorSurfaceAreaViewData =
    createSelectUsesFloorSurfaceAreaViewData(selectStepState);

  const selectBuildingsFootprintToReuseViewData = createSelectBuildingsFootprintToReuseViewData(
    selectStepState,
    selectors.selectSiteSoilsDistribution,
  );
  const selectBuildingsDemolitionInfoViewData = createSelectBuildingsDemolitionInfoViewData(
    selectStepState,
    selectors.selectSiteData,
  );
  const selectExistingBuildingsUsesFloorSurfaceAreaViewData =
    createSelectExistingBuildingsUsesFloorSurfaceAreaViewData(selectStepState);
  const selectNewBuildingsUsesFloorSurfaceAreaViewData =
    createSelectNewBuildingsUsesFloorSurfaceAreaViewData(selectStepState);
  const selectBuildingsNewConstructionIntroductionViewData =
    createSelectBuildingsNewConstructionIntroductionViewData(selectStepState);
  const selectBuildingsNewConstructionInfoViewData =
    createSelectBuildingsNewConstructionInfoViewData(selectStepState);

  const selectSpacesSelectionViewData = createSelectSpacesSelectionViewData(
    selectStepState,
    selectors.selectSiteSoilsDistribution,
  );

  const selectSpacesSurfaceAreaViewData = createSelectSpacesSurfaceAreaViewData(
    selectStepState,
    selectors.selectSiteSurfaceArea,
    selectors.selectSiteSoilsDistribution,
  );

  const selectPublicGreenSpacesSoilsDistributionViewData =
    createSelectPublicGreenSpacesSoilsDistributionViewData(
      selectStepState,
      selectors.selectSiteSoilsDistribution,
    );

  const selectPublicGreenSpacesIntroductionViewData =
    createSelectPublicGreenSpacesIntroductionViewData(selectors.selectSiteSoilsDistribution);

  const selectProjectDeveloperViewData = createSelectProjectDeveloperViewData(
    selectStepState,
    selectUrbanProjectAvailableStakeholders,
    selectUrbanProjectAvailableLocalAuthoritiesStakeholders,
  );
  const selectBuildingsDeveloperViewData = createSelectBuildingsDeveloperViewData(selectStepState);

  const selectSoilsSummaryViewData = createSelectSoilsSummaryViewData(
    selectors.selectSiteSoilsDistribution,
    selectProjectSoilsDistributionByType,
  );

  const selectReinstatementContractOwnerViewData = createSelectReinstatementContractOwnerViewData(
    selectStepState,
    selectUrbanProjectAvailableStakeholders,
    selectUrbanProjectAvailableLocalAuthoritiesStakeholders,
  );

  const selectReinstatementExpensesViewData = createSelectReinstatementExpensesViewData(
    selectStepState,
    selectors.selectSiteSoilsDistribution,
  );
  const selectExpensesBuildingsConstructionAndRehabilitationViewData =
    createSelectExpensesBuildingsConstructionAndRehabilitationViewData(selectStepState);

  const selectUrbanProjectSummaryViewData = createSelectUrbanProjectSummaryViewData(
    selectIsFormStatusValid,
    selectProjectSummary,
    selectProjectSoilsDistribution,
    selectSaveState,
    selectStepsGroupedBySections,
  );

  const selectScheduleProjectionViewData = createSelectScheduleProjectionViewData(selectStepState);

  const selectSoilsDecontaminationViewData = createSelectSoilsDecontaminationViewData(
    selectStepState,
    selectors.selectSiteContaminatedSurfaceArea,
  );

  const selectNavigationBlockerDialogViewData = createSelector(
    selectSaveState,
    selectIsFormStatusValid,
    (saveState, isFormValid) => ({ saveState, isFormValid }),
  );

  const selectUrbanProjectCreationStepperViewData = createSelector(
    selectStepsGroupedBySections,
    selectNextEmptyStep,
    selectSaveState,
    (stepsGroupedBySections, nextEmptyStep, saveState) => ({
      stepsGroupedBySections,
      nextEmptyStep,
      saveState,
    }),
  );

  const selectSiteResaleRevenueViewData = createSelectSiteResaleRevenueViewData(
    selectStepState,
    selectors.selectSiteCityReferenceViewData,
  );

  const selectSitePurchaseAmountsDataView = createSelector(
    selectStepValues("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS"),
    selectStepAnswers("URBAN_PROJECT_STAKEHOLDERS_PROJECT_DEVELOPER"),
    selectors.selectSiteCityReferenceViewData,
    (step, projectDeveloper, siteCityReferenceData) => {
      return {
        futureSiteOwnerName: projectDeveloper?.projectDeveloper?.name,
        defaultValues: step?.defaultValues,
        currentValues: step?.payload,
        landAndRealEstateValues: siteCityReferenceData,
      };
    },
  );

  const selectProjectExpensesSummaryDataView = createSelector(
    selectProjectStepsSequence,
    selectStepState,
    (stepSequence, steps) => {
      return stepSequence.reduce<
        { label: string; name: UrbanProjectCreationStep; value?: number }[]
      >((result, stepId) => {
        if (STEP_TO_GROUP_MAPPING[stepId].groupId !== "EXPENSES") {
          return result;
        }
        if (stepId === "URBAN_PROJECT_EXPENSES_REINSTATEMENT") {
          result.push({
            label: STEP_GROUP_LABELS.EXPENSES_SITE_REINSTATEMENT,
            name: "URBAN_PROJECT_EXPENSES_REINSTATEMENT",
            value: steps.URBAN_PROJECT_EXPENSES_REINSTATEMENT?.completed
              ? sumListWithKey(
                  steps.URBAN_PROJECT_EXPENSES_REINSTATEMENT?.payload?.reinstatementExpenses ?? [],
                  "amount",
                )
              : undefined,
          });
        }
        if (stepId === "URBAN_PROJECT_EXPENSES_INSTALLATION") {
          result.push({
            label: STEP_GROUP_LABELS.EXPENSES_SITE_INSTALLATION,
            name: "URBAN_PROJECT_EXPENSES_INSTALLATION",
            value: steps.URBAN_PROJECT_EXPENSES_INSTALLATION?.completed
              ? sumListWithKey(
                  steps.URBAN_PROJECT_EXPENSES_INSTALLATION?.payload?.installationExpenses ?? [],
                  "amount",
                )
              : undefined,
          });
        }
        if (stepId === "URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION") {
          result.push({
            label: STEP_GROUP_LABELS.EXPENSES_BUILDINGS_CONSTRUCTION,
            name: "URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION",
            value: steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION?.completed
              ? sumObjectValues(
                  steps.URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION?.payload ??
                    {},
                )
              : undefined,
          });
        }
        if (stepId === "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS") {
          result.push({
            label: STEP_GROUP_LABELS.EXPENSES_SITE_PURCHASE,
            name: "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS",
            value: steps.URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS?.completed
              ? sumObjectValues(steps.URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS?.payload ?? {})
              : undefined,
          });
        }
        return result;
      }, []);
    },
  );

  const selectProjectRevenuesSummaryDataView = createSelector(
    selectProjectStepsSequence,
    selectStepState,
    (stepSequence, steps) => {
      return stepSequence.reduce<
        { label: string; name: UrbanProjectCreationStep; value?: number }[]
      >((result, stepId) => {
        if (STEP_TO_GROUP_MAPPING[stepId].groupId !== "REVENUE") {
          return result;
        }
        if (stepId === "URBAN_PROJECT_REVENUE_EXPECTED_SITE_RESALE") {
          result.push({
            label: STEP_GROUP_LABELS.REVENUE_SITE_RESALE,
            name: "URBAN_PROJECT_REVENUE_EXPECTED_SITE_RESALE",
            value: steps.URBAN_PROJECT_REVENUE_EXPECTED_SITE_RESALE?.payload
              ? sumObjectValues(steps.URBAN_PROJECT_REVENUE_EXPECTED_SITE_RESALE?.payload ?? {})
              : undefined,
          });
        }

        if (stepId === "URBAN_PROJECT_REVENUE_BUILDINGS_RESALE") {
          result.push({
            label: STEP_GROUP_LABELS.REVENUE_BUILDINGS_RESALE,
            name: "URBAN_PROJECT_REVENUE_BUILDINGS_RESALE",
            value: steps.URBAN_PROJECT_REVENUE_BUILDINGS_RESALE?.payload
              ? sumObjectValues(steps.URBAN_PROJECT_REVENUE_BUILDINGS_RESALE?.payload ?? {})
              : undefined,
          });
        }

        if (stepId === "URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE") {
          result.push({
            label: STEP_GROUP_LABELS.REVENUE_FINANCIAL_ASSISTANCE,
            name: "URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE",
            value: steps.URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE?.payload
              ? sumListWithKey(
                  steps.URBAN_PROJECT_REVENUE_FINANCIAL_ASSISTANCE?.payload
                    ?.financialAssistanceRevenues ?? [],
                  "amount",
                )
              : undefined,
          });
        }
        return result;
      }, []);
    },
  );

  return {
    selectStepState,
    selectProjectSoilsDistributionByType,
    selectProjectSoilsDistribution,
    selectStepValues,
    selectStepAnswers,
    selectSoilsCarbonStorageDifference,
    selectIsFormStatusValid,
    selectProjectSummary,
    selectStepsGroupedBySections,
    selectNextEmptyStep,
    selectUrbanProjectAvailableStakeholders,
    selectUrbanProjectAvailableLocalAuthoritiesStakeholders,
    selectPendingStepCompletion,
    selectSaveState,
    selectNavigationBlockerDialogViewData,
    selectUrbanProjectCreationStepperViewData,
    selectSiteResaleRevenueViewData,
    selectSitePurchaseAmountsDataView,
    selectPublicGreenSpacesSurfaceAreaViewData,
    selectUsesFloorSurfaceAreaViewData,
    selectBuildingsFootprintToReuseViewData,
    selectBuildingsDemolitionInfoViewData,
    selectExistingBuildingsUsesFloorSurfaceAreaViewData,
    selectNewBuildingsUsesFloorSurfaceAreaViewData,
    selectBuildingsNewConstructionIntroductionViewData,
    selectBuildingsNewConstructionInfoViewData,
    selectSpacesSelectionViewData,
    selectSpacesSurfaceAreaViewData,
    selectPublicGreenSpacesSoilsDistributionViewData,
    selectPublicGreenSpacesIntroductionViewData,
    selectProjectDeveloperViewData,
    selectBuildingsDeveloperViewData,
    selectSoilsSummaryViewData,
    selectReinstatementContractOwnerViewData,
    selectReinstatementExpensesViewData,
    selectExpensesBuildingsConstructionAndRehabilitationViewData,
    selectUrbanProjectSummaryViewData,
    selectScheduleProjectionViewData,
    selectSoilsDecontaminationViewData,
    selectProjectExpensesSummaryDataView,
    selectProjectRevenuesSummaryDataView,
    ...selectors,
  };
};
