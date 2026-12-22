import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { InMemoryCreateSiteService } from "@/features/create-site/infrastructure/create-site-service/inMemoryCreateSiteApi";
import { buildUser } from "@/features/onboarding/core/user.mock";

import { StoreBuilder } from "../__tests__/creation-steps/testUtils";
import { selectDemoResultViewData } from "../steps/final/final.selectors";
import { DEMO_WIZARD_ADDRESS, walkDemoWizard } from "./__tests__/_demoWizardTestHelpers";
import { selectDemoUseCaseContentWizardViewData } from "./demo.selectors";
import { demoSiteSaved } from "./demoSiteSaved.action";

describe("demoSiteSaved", () => {
  it("should be in error state when no user is in store", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const store = new StoreBuilder().withAppDependencies({ createSiteService }).build();
    walkDemoWizard(store);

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
    walkDemoWizard(store, { omit: ["DEMO_SITE_ACTIVITY_SELECTION"] });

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
    walkDemoWizard(store, { omit: ["DEMO_SITE_SURFACE_AREA"] });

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
    walkDemoWizard(store);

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
    walkDemoWizard(store);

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
    walkDemoWizard(store, {
      answers: {
        DEMO_SITE_NATURE_SELECTION: { siteNature: "AGRICULTURAL_OPERATION" },
        DEMO_SITE_ACTIVITY_SELECTION: {
          siteNature: "AGRICULTURAL_OPERATION",
          agriculturalOperationActivity: "POLYCULTURE_AND_LIVESTOCK",
        },
        DEMO_SITE_SURFACE_AREA: { surfaceArea: 15000 },
      },
    });

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState())).toEqual({
      currentStep: "DEMO_CREATION_RESULT",
      saveState: "success",
    });
    expect(createSiteService._demoSites).toEqual([
      {
        id: selectDemoResultViewData(store.getState()).siteId,
        nature: "AGRICULTURAL_OPERATION",
        address: DEMO_WIZARD_ADDRESS,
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
    walkDemoWizard(store, {
      answers: {
        DEMO_SITE_NATURE_SELECTION: { siteNature: "NATURAL_AREA" },
        DEMO_SITE_ACTIVITY_SELECTION: { siteNature: "NATURAL_AREA", naturalAreaType: "FOREST" },
        DEMO_SITE_SURFACE_AREA: { surfaceArea: 40000 },
      },
    });

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState())).toEqual({
      currentStep: "DEMO_CREATION_RESULT",
      saveState: "success",
    });
    expect(createSiteService._demoSites).toEqual([
      {
        id: selectDemoResultViewData(store.getState()).siteId,
        nature: "NATURAL_AREA",
        address: DEMO_WIZARD_ADDRESS,
        surfaceArea: 40000,
        type: "FOREST",
      },
    ]);
  });
});
