import { rootReducer } from "@/app/store/rootReducer";
import type { RootState } from "@/app/store/store";
import { getUrbanProjectInitialState } from "@/features/create-project/core/urban-project/urbanProject.state";

import { relatedSiteData } from "../../__tests__/siteData.mock";
import { DEMO_INITIAL_STATE } from "../../demo/demoProject.reducer";
import { USE_CASE_SELECTION_INITIAL_STATE } from "../../usecase-selection/useCaseSelection.reducer";
import { INITIAL_STATE } from "../renewableEnergy.reducer";
import {
  selectPVClimateAndBiodiversityImpactNoticeViewData,
  selectPVDeveloperViewData,
  selectPVNonSuitableSoilsNoticeViewData,
  selectPVOperatorViewData,
  selectPVReinstatementExpensesViewData,
  selectPVScheduleProjectionViewData,
  selectPVSoilsSummaryViewData,
  selectPVYearlyProjectedRevenueViewData,
  selectSoilsDecontaminationViewData,
} from "../renewableEnergyProject.selectors";
import type { RenewableEnergyStepsState } from "../step-handlers/stepHandler.type";
import { exhaustiveSteps } from "./projectData.mock";

const siteData = {
  ...relatedSiteData,
  nature: "FRICHE" as const,
  hasContaminatedSoils: true,
  contaminatedSoilSurface: 5000,
  soilsDistribution: {
    BUILDINGS: 3000,
    MINERAL_SOIL: 5000,
    ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 10000,
  },
};

const initialRootState = rootReducer(undefined, { type: "@@INIT" });

const buildState = (
  stepOverrides: Partial<RenewableEnergyStepsState> = {},
): RootState["projectCreation"] =>
  ({
    projectId: "",
    siteData,
    siteDataLoadingState: "success",
    siteCityReferenceData: { loadingState: "idle" },
    renewableEnergyProject: {
      ...INITIAL_STATE,
      createMode: "custom",
      steps: { ...exhaustiveSteps, ...stepOverrides },
    },
    urbanProject: getUrbanProjectInitialState("URBAN_PROJECT_USES_INTRODUCTION"),
    surfaceAreaInputMode: "percentage",
    demoProject: DEMO_INITIAL_STATE,
    useCaseSelection: USE_CASE_SELECTION_INITIAL_STATE,
    currentProjectFlow: "USE_CASE_SELECTION",
  }) satisfies RootState["projectCreation"];

const MOCK_STATE: RootState = {
  ...initialRootState,
  projectCreation: buildState(),
  currentUser: {
    currentUser: {
      id: "user-1",
      email: "test@example.com",
      firstName: "John",
      lastName: "Doe",
      structureName: "My company",
      structureType: "company" as const,
      structureActivity: "other" as const,
      isAdmin: false,
    },
    currentUserState: "authenticated" as const,
    createUserState: "success" as const,
  },
};

describe("Photovoltaic ViewData selectors", () => {
  describe("selectPVDeveloperViewData", () => {
    it("returns available stakeholders lists", () => {
      const viewData = selectPVDeveloperViewData(MOCK_STATE);
      expect(viewData).toEqual({
        availableStakeholdersList: expect.any(Array),
        availableLocalAuthoritiesStakeholders: expect.any(Array),
      });
      expect(viewData.availableStakeholdersList.length).toBeGreaterThan(0);
    });
  });

  describe("selectPVOperatorViewData", () => {
    it("returns currentUser structure and futureOperator initialValue", () => {
      const viewData = selectPVOperatorViewData(MOCK_STATE);
      expect(viewData).toEqual({
        currentUser: {
          name: "My company",
          type: "company",
          activity: "other",
        },
        initialValue: {
          name: "Future operating company name",
          structureType: "company",
        },
      });
    });
  });

  describe("selectPVSoilsSummaryViewData", () => {
    it("returns site and project soils distributions", () => {
      const viewData = selectPVSoilsSummaryViewData(MOCK_STATE);
      expect(viewData).toEqual({
        siteSoilsDistribution: siteData.soilsDistribution,
        projectSoilsDistribution: {
          BUILDINGS: 3000,
          ARTIFICIAL_TREE_FILLED: 5000,
          FOREST_MIXED: 60000,
          MINERAL_SOIL: 5000,
          IMPERMEABLE_SOILS: 1300,
        },
      });
    });
  });

  describe("selectPVNonSuitableSoilsNoticeViewData", () => {
    it("returns photovoltaic panels surface area and suitable surface area", () => {
      const viewData = selectPVNonSuitableSoilsNoticeViewData(MOCK_STATE);
      expect(viewData).toEqual({
        photovoltaicPanelsSurfaceArea: 40000,
        suitableSurfaceArea: 15000,
      });
    });
  });

  describe("selectPVClimateAndBiodiversityImpactNoticeViewData", () => {
    it("returns biodiversity impact data", () => {
      const viewData = selectPVClimateAndBiodiversityImpactNoticeViewData(MOCK_STATE);
      expect(viewData).toEqual({
        hasTransformationNegativeImpact: expect.any(Boolean),
        biodiversityAndClimateSensitiveSoilsSurfaceAreaDestroyed: expect.any(Number),
        futureBiodiversityAndClimateSensitiveSoilsSurfaceArea: expect.any(Number),
      });
    });
  });

  describe("selectSoilsDecontaminationViewData", () => {
    it("returns the stored plan and surface with the site contaminated surface", () => {
      const viewData = selectSoilsDecontaminationViewData(MOCK_STATE);
      expect(viewData).toEqual({
        initialValues: { decontaminationPlan: "partial", decontaminatedSurfaceArea: 1000 },
        contaminatedSoilSurface: 5000,
      });
    });

    it("returns no initial values when the step was not answered", () => {
      const viewData = selectSoilsDecontaminationViewData({
        ...MOCK_STATE,
        projectCreation: buildState({ RENEWABLE_ENERGY_SOILS_DECONTAMINATION: undefined }),
      });
      expect(viewData).toEqual({ initialValues: undefined, contaminatedSoilSurface: 5000 });
    });
  });

  describe("selectPVScheduleProjectionViewData", () => {
    it("returns schedule initial values and hasReinstatement based on step state", () => {
      const viewData = selectPVScheduleProjectionViewData(MOCK_STATE);
      expect(viewData).toEqual({
        initialValues: expect.any(Object),
        hasReinstatement: false,
      });
    });
  });

  describe("selectPVReinstatementExpensesViewData", () => {
    it("returns decontaminated surface area and reinstatement expenses", () => {
      const viewData = selectPVReinstatementExpensesViewData(MOCK_STATE);
      expect(viewData).toEqual({
        decontaminatedSurfaceArea: 1000,
        reinstatementExpenses: [{ amount: 34500, purpose: "demolition" }],
      });
    });
  });

  describe("selectPVYearlyProjectedRevenueViewData", () => {
    it("returns currentValues and no suggestedValues", () => {
      const viewData = selectPVYearlyProjectedRevenueViewData(MOCK_STATE);
      expect(viewData).toEqual({
        currentValues: expect.any(Object),
        suggestedValues: undefined,
      });
    });
  });
});
