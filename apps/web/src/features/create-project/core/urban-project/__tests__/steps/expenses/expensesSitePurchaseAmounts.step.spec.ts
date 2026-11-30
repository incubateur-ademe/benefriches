import type { SiteNature } from "shared";
import { describe, expect, it } from "vitest";

import { creationProjectFormUrbanActions } from "../../../urbanProject.actions";
import { mockSiteData } from "../../_siteData.mock";
import { getCurrentStep, StoreBuilder } from "../../_testStoreHelpers";

const { previousStepRequested, stepCompletionRequested } = creationProjectFormUrbanActions;

const testScenarios = {
  withBuildingsAndContamination: mockSiteData,
  nonFriche: {
    ...mockSiteData,
    nature: "AGRICULTURAL_OPERATION" as SiteNature,
  },
};

describe("Urban project creation - Steps - Expenses site purchase amounts navigation", () => {
  it("should handle expenses navigation based on site nature", () => {
    // Arrange — friche with site/buildings resale selections already made
    const storeFriche = new StoreBuilder()
      .withSiteData(testScenarios.withBuildingsAndContamination)
      .withSteps({
        URBAN_PROJECT_STAKEHOLDERS_PROJECT_DEVELOPER: {
          completed: true,
          payload: { projectDeveloper: { name: "Test", structureType: "company" } },
        },
        URBAN_PROJECT_STAKEHOLDERS_REINSTATEMENT_CONTRACT_OWNER: {
          completed: true,
          payload: { reinstatementContractOwner: { name: "Test2", structureType: "company" } },
        },
        URBAN_PROJECT_SITE_RESALE_SELECTION: {
          completed: true,
          payload: { siteResaleSelection: "yes" },
        },
        URBAN_PROJECT_STAKEHOLDERS_BUILDINGS_DEVELOPER: {
          completed: true,
          payload: {
            developerWillBeBuildingsConstructor: true,
            buildingsResalePlannedAfterDevelopment: false,
          },
        },
      })
      .withCurrentStep("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS")
      .build();

    // Act / Assert — friche: site purchase amounts → reinstatement expenses, then back
    storeFriche.dispatch(
      stepCompletionRequested({
        stepId: "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS",
        answers: { sitePurchaseSellingPrice: 500000, sitePurchasePropertyTransferDuties: 50000 },
      }),
    );

    expect(getCurrentStep(storeFriche)).toBe("URBAN_PROJECT_EXPENSES_REINSTATEMENT");

    storeFriche.dispatch(previousStepRequested());
    expect(getCurrentStep(storeFriche)).toBe("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS");

    // Arrange — non-friche: no reinstatement step in sequence
    const storeNonFriche = new StoreBuilder()
      .withSiteData(testScenarios.nonFriche)
      .withCurrentStep("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS")
      .build();

    // Act / Assert — non-friche: site purchase amounts → installation expenses (skips reinstatement)
    storeNonFriche.dispatch(
      stepCompletionRequested({
        stepId: "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS",
        answers: { sitePurchaseSellingPrice: 500000 },
      }),
    );

    expect(getCurrentStep(storeNonFriche)).toBe("URBAN_PROJECT_EXPENSES_INSTALLATION");
  });

  it("skips reinstatement expenses both ways on a friche that involves no reinstatement", () => {
    // Arrange
    const store = new StoreBuilder()
      .withSiteData(mockSiteData)
      .withSteps({
        URBAN_PROJECT_INVOLVES_REINSTATEMENT: {
          completed: true,
          payload: { involvesReinstatement: false },
        },
      })
      .withCurrentStep("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS")
      .build();

    // Act / Assert — forward skips reinstatement expenses
    store.dispatch(
      stepCompletionRequested({
        stepId: "URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS",
        answers: { sitePurchaseSellingPrice: 500000 },
      }),
    );
    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_EXPENSES_INSTALLATION");

    // Act / Assert — back from installation skips reinstatement expenses too
    store.dispatch(previousStepRequested());
    expect(getCurrentStep(store)).toBe("URBAN_PROJECT_EXPENSES_SITE_PURCHASE_AMOUNTS");
  });
});
