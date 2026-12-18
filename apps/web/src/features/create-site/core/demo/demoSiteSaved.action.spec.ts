import type { Address } from "shared";

import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { InMemoryCreateSiteService } from "@/features/create-site/infrastructure/create-site-service/inMemoryCreateSiteApi";
import { buildUser } from "@/features/onboarding/core/user.mock";

import { StoreBuilder } from "../__tests__/creation-steps/testUtils";
import { selectDemoResultViewData } from "../steps/final/final.selectors";
import { siteCreationInitiated } from "../steps/introduction/introduction.actions";
import { selectDemoUseCaseContentWizardViewData } from "./demo.selectors";
import { nextStepRequested, stepCompletionRequested } from "./demoFactory";
import { demoSiteSaved } from "./demoSiteSaved.action";

const BLAJAN_ADDRESS: Address = {
  banId: "31070_p4ur8e",
  value: "Sendere 31350 Blajan",
  city: "Blajan",
  cityCode: "31070",
  postCode: "31350",
  streetName: "Sendere",
  long: 0.664699,
  lat: 43.260859,
};

describe("demoSiteSaved", () => {
  it("should be in error state when no user is in store", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder().withAppDependencies({ createSiteService }).build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState())).toEqual({
      currentStep: "DEMO_CREATION_RESULT",
      saveState: "error",
    });
    expect(createSiteService._demoSites).toEqual([]);
  });

  it("should be in error state when the site activity step is not answered", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState()).saveState).toEqual("error");
    expect(createSiteService._demoSites).toEqual([]);
  });

  it("should be in error state when site data is not valid (surface area step not answered)", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState()).saveState).toEqual("error");
    expect(createSiteService._demoSites).toEqual([]);
  });

  it("should be in error state and not track site creation when createSiteService fails", async () => {
    const failingCreateService = new InMemoryCreateSiteService();
    failingCreateService.shouldFailOnCall();
    const analyticsService = new InMemoryAnalytics();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService: failingCreateService, analyticsService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState()).saveState).toEqual("error");
    expect(analyticsService._events).toEqual([]);
  });

  it("should track demo site creation once saved", async () => {
    const analyticsService = new InMemoryAnalytics();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService: new InMemoryCreateSiteService(), analyticsService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(analyticsService._events).toEqual([
      { category: "site-creation", action: "created", name: "site-created-express" },
    ]);
  });

  it("should save an agricultural operation with its activity", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "AGRICULTURAL_OPERATION" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: {
          siteNature: "AGRICULTURAL_OPERATION",
          agriculturalOperationActivity: "POLYCULTURE_AND_LIVESTOCK",
        },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState())).toEqual({
      currentStep: "DEMO_CREATION_RESULT",
      saveState: "success",
    });
    expect(createSiteService._demoSites).toEqual([
      {
        id: selectDemoResultViewData(store.getState()).siteId,
        nature: "AGRICULTURAL_OPERATION",
        address: BLAJAN_ADDRESS,
        surfaceArea: 15000,
        activity: "POLYCULTURE_AND_LIVESTOCK",
      },
    ]);
  });

  it("should save a natural area with its type", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder()
      .withCurrentUser(buildUser())
      .withAppDependencies({ createSiteService })
      .build();
    store.dispatch(siteCreationInitiated({ createMode: "demo" }));
    store.dispatch(nextStepRequested());
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "NATURAL_AREA" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "NATURAL_AREA", naturalAreaType: "FOREST" },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ADDRESS",
        answers: { address: BLAJAN_ADDRESS },
      }),
    );
    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 40000 },
      }),
    );

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState())).toEqual({
      currentStep: "DEMO_CREATION_RESULT",
      saveState: "success",
    });
    expect(createSiteService._demoSites).toEqual([
      {
        id: selectDemoResultViewData(store.getState()).siteId,
        nature: "NATURAL_AREA",
        address: BLAJAN_ADDRESS,
        surfaceArea: 40000,
        type: "FOREST",
      },
    ]);
  });
});
