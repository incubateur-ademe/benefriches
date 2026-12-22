import type { ActionReducerMapBuilder } from "@reduxjs/toolkit";
import { createReducer } from "@reduxjs/toolkit";

import { getCarbonStorageFailureState } from "@/shared/core/gateways/SoilsCarbonStorageGateway";
import type { StepUpdateResult } from "@/shared/core/wizard-form/helpers/computeStepChanges";

import type { ProjectCreationState } from "../createProject.reducer";
import type { SoilsCarbonStorageResult } from "../project-form/soilsCarbonStorage.types";
import { saveReconversionProject } from "./actions/customProjectSaved.action";
import {
  creationRenewableEnergyFormActions,
  fetchCurrentAndProjectedSoilsCarbonStorage,
  fetchPhotovoltaicExpectedAnnualPowerPerformanceForLocation,
} from "./renewableEnergy.actions";
import { addRenewableEnergyFormCasesToBuilder } from "./renewableEnergyForm.reducer";
import type {
  AnswersByStep,
  AnswerStepId,
  RenewableEnergyCreationStep,
} from "./renewableEnergySteps";
import type { RenewableEnergyStepsState } from "./step-handlers/stepHandler.type";
import { answerStepHandlers } from "./step-handlers/stepHandlerRegistry";

export type RenewableEnergyProjectState = {
  createMode: "demo" | "custom" | undefined;
  saveState: "idle" | "dirty" | "loading" | "success" | "error";
  currentStep: RenewableEnergyCreationStep;
  stepsSequence: RenewableEnergyCreationStep[];
  firstSequenceStep: RenewableEnergyCreationStep;
  steps: RenewableEnergyStepsState;
  pendingStepCompletion?: {
    changes: StepUpdateResult<RenewableEnergyCreationStep, AnswersByStep, AnswerStepId>;
    showAlert: boolean;
  };
  soilsCarbonStorage:
    | {
        loadingState: "idle" | "loading" | "error" | "unavailable";
        current: undefined;
        projected: undefined;
      }
    | {
        loadingState: "success";
        current: SoilsCarbonStorageResult;
        projected: SoilsCarbonStorageResult;
      };
  expectedPhotovoltaicPerformance: {
    loadingState: "idle" | "loading" | "success" | "error";
    expectedPerformanceMwhPerYear?: number;
  };
};

const FIRST_CUSTOM_STEP: RenewableEnergyCreationStep =
  "RENEWABLE_ENERGY_PHOTOVOLTAIC_KEY_PARAMETER";

export const INITIAL_STATE: RenewableEnergyProjectState = {
  createMode: undefined,
  currentStep: FIRST_CUSTOM_STEP,
  stepsSequence: [],
  firstSequenceStep: FIRST_CUSTOM_STEP,
  steps: {},
  pendingStepCompletion: undefined,
  saveState: "idle",
  soilsCarbonStorage: {
    loadingState: "idle",
    current: undefined,
    projected: undefined,
  },
  expectedPhotovoltaicPerformance: {
    loadingState: "idle",
    expectedPerformanceMwhPerYear: undefined,
  },
};

// Save thunk
const addSaveReconversionProjectCases = (
  builder: ActionReducerMapBuilder<ProjectCreationState>,
) => {
  builder.addCase(saveReconversionProject.pending, (state) => {
    state.renewableEnergyProject.saveState = "loading";
  });
  builder.addCase(saveReconversionProject.fulfilled, (state) => {
    state.renewableEnergyProject.saveState = "success";
    state.renewableEnergyProject.currentStep = "RENEWABLE_ENERGY_CREATION_RESULT";
  });
  builder.addCase(saveReconversionProject.rejected, (state) => {
    state.renewableEnergyProject.saveState = "error";
    state.renewableEnergyProject.currentStep = "RENEWABLE_ENERGY_CREATION_RESULT";
  });
};

// Async thunks
const addAsyncThunkCases = (builder: ActionReducerMapBuilder<ProjectCreationState>) => {
  builder.addCase(fetchPhotovoltaicExpectedAnnualPowerPerformanceForLocation.pending, (state) => {
    state.renewableEnergyProject.expectedPhotovoltaicPerformance.loadingState = "loading";
  });
  builder.addCase(
    fetchPhotovoltaicExpectedAnnualPowerPerformanceForLocation.fulfilled,
    (state, action) => {
      state.renewableEnergyProject.expectedPhotovoltaicPerformance.loadingState = "success";
      state.renewableEnergyProject.expectedPhotovoltaicPerformance.expectedPerformanceMwhPerYear =
        action.payload.expectedPerformanceMwhPerYear;
    },
  );
  builder.addCase(fetchPhotovoltaicExpectedAnnualPowerPerformanceForLocation.rejected, (state) => {
    state.renewableEnergyProject.expectedPhotovoltaicPerformance.loadingState = "error";
  });

  builder.addCase(fetchCurrentAndProjectedSoilsCarbonStorage.pending, (state) => {
    state.renewableEnergyProject.soilsCarbonStorage.loadingState = "loading";
  });
  builder.addCase(fetchCurrentAndProjectedSoilsCarbonStorage.fulfilled, (state, action) => {
    state.renewableEnergyProject.soilsCarbonStorage = {
      loadingState: "success",
      current: action.payload.current,
      projected: action.payload.projected,
    };
  });
  builder.addCase(fetchCurrentAndProjectedSoilsCarbonStorage.rejected, (state, action) => {
    state.renewableEnergyProject.soilsCarbonStorage.loadingState = getCarbonStorageFailureState(
      action.error,
    );
  });
};

// Sub-reducer composed via reduce-reducers in createProject.reducer.ts.
// Initial state is always provided by the parent reducer; this placeholder is never used.
export const renewableEnergyProjectReducer = createReducer(
  {} as ProjectCreationState,
  (builder) => {
    addRenewableEnergyFormCasesToBuilder<ProjectCreationState>(
      builder,
      creationRenewableEnergyFormActions,
      {
        config: {
          stepChangesNextMode: "step_order",
          finalSummaryFallbackStep: "RENEWABLE_ENERGY_FINAL_SUMMARY",
          onPreviousStepFallback: (state) => {
            state.currentProjectFlow = "USE_CASE_SELECTION";
          },
        },
        registry: answerStepHandlers,
        selectForm: (state) => state.renewableEnergyProject,
        buildContext: (state) => ({
          siteData: state.siteData,
          siteCityReferenceData: state.siteCityReferenceData,
        }),
      },
    );
    addSaveReconversionProjectCases(builder);
    addAsyncThunkCases(builder);
  },
);
