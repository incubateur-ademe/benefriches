import { InMemoryCreateSiteService } from "../../../infrastructure/create-site-service/inMemoryCreateSiteApi";
import { DEMO_WIZARD_ADDRESS, walkDemoWizard } from "../../demo/__tests__/_demoWizardTestHelpers";
import { selectDemoUseCaseContentWizardViewData } from "../../demo/demo.selectors";
import { demoSiteSaved } from "../../demo/demoSiteSaved.action";
import { buildBehaviourNetStore, demoSiteId } from "./testHelpers";

// Demo creation runs exclusively on the demo/DEMO_* engine: the site-creation wizard routes
// createMode "demo" straight to the demo step content and stepper (SiteCreationWizard.tsx), and
// saves through demoSiteSaved (its failure paths and per-nature payloads are covered in
// demo/demoSiteSaved.action.spec.ts). This behaviour net walks the path a user actually takes.
describe("Site creation behaviour net — demo", () => {
  it("walks a fully-answered demo wizard for a friche, asserting the current step and the exact submitted payload", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const { store } = buildBehaviourNetStore(createSiteService);

    const visitedSteps = walkDemoWizard(store, {
      answers: {
        DEMO_SITE_NATURE_SELECTION: { siteNature: "FRICHE" },
        DEMO_SITE_ACTIVITY_SELECTION: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
        DEMO_SITE_ADDRESS: { address: DEMO_WIZARD_ADDRESS },
        DEMO_SITE_SURFACE_AREA: { surfaceArea: 15000 },
      },
    });
    expect(visitedSteps).toEqual([
      "DEMO_SITE_NATURE_SELECTION",
      "DEMO_SITE_ACTIVITY_SELECTION",
      "DEMO_SITE_ADDRESS",
      "DEMO_SITE_SURFACE_AREA",
      "DEMO_CREATION_RESULT",
    ]);

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState()).saveState).toEqual("success");
    expect(createSiteService._demoSites).toEqual([
      {
        id: demoSiteId(store),
        nature: "FRICHE",
        address: DEMO_WIZARD_ADDRESS,
        surfaceArea: 15000,
        fricheActivity: "INDUSTRY",
      },
    ]);
  });
});
