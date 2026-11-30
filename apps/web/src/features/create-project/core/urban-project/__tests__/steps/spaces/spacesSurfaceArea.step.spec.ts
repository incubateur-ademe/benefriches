import { describe, it, expect } from "vitest";

import { getProjectData } from "@/features/create-project/core/urban-project/helpers/readers/projectDataReaders";

import { creationProjectFormUrbanActions } from "../../../urbanProject.actions";
import type { UrbanProjectStepsState } from "../../../urbanProject.state";
import { getCurrentStep, StoreBuilder } from "../../_testStoreHelpers";

const { stepCompletionRequested, stepCompletionConfirmed } = creationProjectFormUrbanActions;

const getReinstatementCosts = (store: ReturnType<StoreBuilder["build"]>) =>
  getProjectData(store.getState().projectCreation.urbanProject.form.steps).reinstatementCosts;

describe("Urban project creation - Steps - Spaces surface area", () => {
  it("should complete step and go to URBAN_PROJECT_SPACES_SOILS_SUMMARY", () => {
    const store = new StoreBuilder()
      .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
      .withSteps({
        URBAN_PROJECT_USES_SELECTION: {
          completed: true,
          payload: { usesSelection: ["RESIDENTIAL", "PUBLIC_GREEN_SPACES"] },
        },
        URBAN_PROJECT_BUILDINGS_USES_FLOOR_SURFACE_AREA: {
          completed: true,
          payload: { usesFloorSurfaceAreaDistribution: { RESIDENTIAL: 8000 } },
        },
        URBAN_PROJECT_SPACES_SELECTION: {
          completed: true,
          payload: {
            spacesSelection: [
              "BUILDINGS",
              "IMPERMEABLE_SOILS",
              "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
            ],
          },
        },
      })
      .build();

    store.dispatch(
      creationProjectFormUrbanActions.stepCompletionRequested({
        stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
        answers: {
          spacesSurfaceAreaDistribution: {
            BUILDINGS: 3000,
            IMPERMEABLE_SOILS: 4000,
            ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 3000,
          },
        },
      }),
    );

    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_SPACES_SOILS_SUMMARY");
  });

  it("should return previous as URBAN_PROJECT_SPACES_SELECTION", () => {
    const store = new StoreBuilder()
      .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
      .withSteps({
        URBAN_PROJECT_USES_SELECTION: {
          completed: true,
          payload: { usesSelection: ["RESIDENTIAL"] },
        },
        URBAN_PROJECT_BUILDINGS_USES_FLOOR_SURFACE_AREA: {
          completed: true,
          payload: { usesFloorSurfaceAreaDistribution: { RESIDENTIAL: 15000 } },
        },
        URBAN_PROJECT_SPACES_SELECTION: {
          completed: true,
          payload: { spacesSelection: ["BUILDINGS", "IMPERMEABLE_SOILS"] },
        },
      })
      .build();

    store.dispatch(creationProjectFormUrbanActions.previousStepRequested());

    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_SPACES_SELECTION");
  });

  it("should invalidate the buildings footprint to reuse answer when the project building footprint changes", () => {
    const store = new StoreBuilder()
      .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
      .withSteps({
        URBAN_PROJECT_USES_SELECTION: {
          completed: true,
          payload: { usesSelection: ["RESIDENTIAL"] },
        },
        URBAN_PROJECT_BUILDINGS_USES_FLOOR_SURFACE_AREA: {
          completed: true,
          payload: { usesFloorSurfaceAreaDistribution: { RESIDENTIAL: 3000 } },
        },
        URBAN_PROJECT_SPACES_SELECTION: {
          completed: true,
          payload: { spacesSelection: ["BUILDINGS", "IMPERMEABLE_SOILS"] },
        },
        URBAN_PROJECT_SPACES_SURFACE_AREA: {
          completed: true,
          payload: {
            spacesSurfaceAreaDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
          },
        },
        URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE: {
          completed: true,
          payload: { buildingsFootprintToReuse: 1000 },
        },
      })
      .build();

    store.dispatch(
      creationProjectFormUrbanActions.stepCompletionRequested({
        stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
        answers: {
          spacesSurfaceAreaDistribution: {
            BUILDINGS: 2500,
            IMPERMEABLE_SOILS: 7500,
          },
        },
      }),
    );
    store.dispatch(creationProjectFormUrbanActions.stepCompletionConfirmed());

    // Navigation proceeds to the soils summary and the now-stale footprint answer is invalidated
    // (cleared, so it drops out of the submitted project data until re-entered).
    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_SPACES_SOILS_SUMMARY");
    const projectData = getProjectData(store.getState().projectCreation.urbanProject.form.steps);
    expect(projectData.buildingsFootprintToReuse).toBeUndefined();
  });

  it("should delete every persisted buildings answer when the project building footprint drops to 0", () => {
    const store = new StoreBuilder()
      .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
      .withSteps({
        URBAN_PROJECT_USES_SELECTION: {
          completed: true,
          payload: { usesSelection: ["RESIDENTIAL"] },
        },
        URBAN_PROJECT_BUILDINGS_USES_FLOOR_SURFACE_AREA: {
          completed: true,
          payload: { usesFloorSurfaceAreaDistribution: { RESIDENTIAL: 3000 } },
        },
        URBAN_PROJECT_SPACES_SELECTION: {
          completed: true,
          payload: { spacesSelection: ["BUILDINGS", "IMPERMEABLE_SOILS"] },
        },
        URBAN_PROJECT_SPACES_SURFACE_AREA: {
          completed: true,
          payload: {
            spacesSurfaceAreaDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
          },
        },
        URBAN_PROJECT_BUILDINGS_FOOTPRINT_TO_REUSE: {
          completed: true,
          payload: { buildingsFootprintToReuse: 1000 },
        },
        URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER: {
          completed: true,
          payload: {
            developerWillBeBuildingsConstructor: true,
            buildingsResalePlannedAfterDevelopment: true,
          },
        },
        URBAN_PROJECT_REVENUE_BUILDINGS_RESALE: {
          completed: true,
          payload: { buildingsResaleSellingPrice: 500000 },
        },
        URBAN_PROJECT_EXPENSES_BUILDINGS_CONSTRUCTION_AND_REHABILITATION: {
          completed: true,
          payload: { buildingsConstructionWorks: 90000 },
        },
      })
      .build();

    store.dispatch(
      creationProjectFormUrbanActions.stepCompletionRequested({
        stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
        answers: {
          spacesSurfaceAreaDistribution: { IMPERMEABLE_SOILS: 10000 },
        },
      }),
    );
    store.dispatch(creationProjectFormUrbanActions.stepCompletionConfirmed());

    // Without a buildings footprint the project no longer has buildings: every buildings answer,
    // including the developer and resale ones, is cascaded away.
    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_SPACES_SOILS_SUMMARY");
    const projectData = getProjectData(store.getState().projectCreation.urbanProject.form.steps);
    expect(projectData.developmentPlan?.features.buildingsFloorAreaDistribution).toEqual({});
    expect(projectData.buildingsFootprintToReuse).toBeUndefined();
    expect(projectData.developerWillBeBuildingsConstructor).toBeUndefined();
    expect(projectData.futureOperator).toBeUndefined();
    expect(projectData.buildingsResaleExpectedSellingPrice).toBeUndefined();
    expect(projectData.buildingsConstructionAndRehabilitationExpenses).toBeUndefined();
  });

  describe("cascading to reinstatement expenses", () => {
    // FRICHE without contaminated soils, whose project initially keeps the site soils as they are.
    const SITE = {
      nature: "FRICHE" as const,
      hasContaminatedSoils: false,
      contaminatedSoilSurface: 0,
      surfaceArea: 10000,
      soilsDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
    };

    // payload equals defaultValues => generated for the initial distribution (site soils kept as is):
    // demolition and asbestos removal of the 3000 m2 of site buildings, nothing else.
    const generatedReinstatementExpenses: UrbanProjectStepsState["URBAN_PROJECT_EXPENSES_REINSTATEMENT"] =
      {
        completed: true,
        payload: {
          reinstatementExpenses: [
            { purpose: "asbestos_removal", amount: 225000 },
            { purpose: "deimpermeabilization", amount: 0 },
            { purpose: "demolition", amount: 225000 },
            { purpose: "sustainable_soils_reinstatement", amount: 0 },
            { purpose: "remediation", amount: 0 },
          ],
        },
        defaultValues: {
          reinstatementExpenses: [
            { purpose: "asbestos_removal", amount: 225000 },
            { purpose: "deimpermeabilization", amount: 0 },
            { purpose: "demolition", amount: 225000 },
            { purpose: "sustainable_soils_reinstatement", amount: 0 },
            { purpose: "remediation", amount: 0 },
          ],
        },
      };

    it("recomputes generated reinstatement expenses when the buildings footprint changes", () => {
      const store = new StoreBuilder()
        .withSiteData(SITE)
        .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
        .withSteps({
          URBAN_PROJECT_SPACES_SELECTION: {
            completed: true,
            payload: {
              spacesSelection: [
                "BUILDINGS",
                "IMPERMEABLE_SOILS",
                "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
              ],
            },
          },
          URBAN_PROJECT_SPACES_SURFACE_AREA: {
            completed: true,
            payload: {
              spacesSurfaceAreaDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
            },
          },
          URBAN_PROJECT_EXPENSES_REINSTATEMENT: generatedReinstatementExpenses,
        })
        .build();

      store.dispatch(
        stepCompletionRequested({
          stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
          answers: {
            spacesSurfaceAreaDistribution: {
              BUILDINGS: 1000,
              IMPERMEABLE_SOILS: 7000,
              ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 2000,
            },
          },
        }),
      );
      store.dispatch(stepCompletionConfirmed());

      // 2000 m2 deimpermeabilized (10 €/m2) and turned into artificial green soils (45 €/m2).
      expect(getReinstatementCosts(store)).toEqual([
        { purpose: "asbestos_removal", amount: 225000 },
        { purpose: "deimpermeabilization", amount: 20000 },
        { purpose: "demolition", amount: 225000 },
        { purpose: "sustainable_soils_reinstatement", amount: 90000 },
        { purpose: "remediation", amount: 0 },
      ]);
    });

    it("recomputes generated reinstatement expenses when surfaces are reallocated with the same buildings footprint", () => {
      const store = new StoreBuilder()
        .withSiteData(SITE)
        .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
        .withSteps({
          URBAN_PROJECT_SPACES_SELECTION: {
            completed: true,
            payload: {
              spacesSelection: [
                "BUILDINGS",
                "IMPERMEABLE_SOILS",
                "ARTIFICIAL_GRASS_OR_BUSHES_FILLED",
              ],
            },
          },
          URBAN_PROJECT_SPACES_SURFACE_AREA: {
            completed: true,
            payload: {
              spacesSurfaceAreaDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
            },
          },
          URBAN_PROJECT_EXPENSES_REINSTATEMENT: generatedReinstatementExpenses,
        })
        .build();

      store.dispatch(
        stepCompletionRequested({
          stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
          answers: {
            spacesSurfaceAreaDistribution: {
              BUILDINGS: 3000,
              IMPERMEABLE_SOILS: 4000,
              ARTIFICIAL_GRASS_OR_BUSHES_FILLED: 3000,
            },
          },
        }),
      );
      store.dispatch(stepCompletionConfirmed());

      // 3000 m2 deimpermeabilized (10 €/m2) and turned into artificial green soils (45 €/m2).
      expect(getReinstatementCosts(store)).toEqual([
        { purpose: "asbestos_removal", amount: 225000 },
        { purpose: "deimpermeabilization", amount: 30000 },
        { purpose: "demolition", amount: 225000 },
        { purpose: "sustainable_soils_reinstatement", amount: 135000 },
        { purpose: "remediation", amount: 0 },
      ]);
    });

    it("keeps user-entered reinstatement expenses when the surfaces are reallocated", () => {
      const userEnteredReinstatementExpenses = [
        { purpose: "asbestos_removal" as const, amount: 1000 },
        { purpose: "deimpermeabilization" as const, amount: 2000 },
        { purpose: "demolition" as const, amount: 3000 },
        { purpose: "sustainable_soils_reinstatement" as const, amount: 4000 },
        { purpose: "remediation" as const, amount: 5000 },
      ];
      const store = new StoreBuilder()
        .withSiteData(SITE)
        .withCurrentStep("URBAN_PROJECT_SPACES_SURFACE_AREA")
        .withSteps({
          URBAN_PROJECT_SPACES_SELECTION: {
            completed: true,
            payload: { spacesSelection: ["BUILDINGS", "IMPERMEABLE_SOILS", "PRAIRIE_GRASS"] },
          },
          URBAN_PROJECT_SPACES_SURFACE_AREA: {
            completed: true,
            payload: {
              spacesSurfaceAreaDistribution: { BUILDINGS: 3000, IMPERMEABLE_SOILS: 7000 },
            },
          },
          URBAN_PROJECT_EXPENSES_REINSTATEMENT: {
            completed: true,
            payload: { reinstatementExpenses: userEnteredReinstatementExpenses },
            defaultValues: generatedReinstatementExpenses.defaultValues,
          },
        })
        .build();

      store.dispatch(
        stepCompletionRequested({
          stepId: "URBAN_PROJECT_SPACES_SURFACE_AREA",
          answers: {
            spacesSurfaceAreaDistribution: { IMPERMEABLE_SOILS: 7000, PRAIRIE_GRASS: 3000 },
          },
        }),
      );
      store.dispatch(stepCompletionConfirmed());

      expect(getReinstatementCosts(store)).toEqual(userEnteredReinstatementExpenses);
    });
  });
});
