import type { Address } from "shared";

import { InMemoryCreateSiteService } from "../../../infrastructure/create-site-service/inMemoryCreateSiteApi";
import {
  selectDemoCurrentStep,
  selectDemoUseCaseContentWizardViewData,
} from "../../demo/demo.selectors";
import { nextStepRequested, stepCompletionRequested } from "../../demo/demoFactory";
import { demoSiteSaved } from "../../demo/demoSiteSaved.action";
import { siteCreationInitiated } from "../../steps/introduction/introduction.actions";
import { buildBehaviourNetStore, demoSiteId } from "./testHelpers";

// Demo creation runs exclusively on the demo/DEMO_* engine: the site-creation wizard routes
// createMode "demo" straight to the demo step content and stepper (SiteCreationWizard.tsx), and
// saves through demoSiteSaved (its failure paths and per-nature payloads are covered in
// demo/demoSiteSaved.action.spec.ts). This behaviour net walks the path a user actually takes.
const ADDRESS: Address = {
  banId: "31070_p4ur8e",
  value: "Sendere 31350 Blajan",
  city: "Blajan",
  cityCode: "31070",
  postCode: "31350",
  streetName: "Sendere",
  long: 0.664699,
  lat: 43.260859,
};

describe("Site creation behaviour net — demo", () => {
  it("walks a fully-answered demo wizard for a friche, asserting the current step and the exact submitted payload", async () => {
    const createSiteService = new InMemoryCreateSiteService();
    const { store } = buildBehaviourNetStore(createSiteService);

    store.dispatch(siteCreationInitiated({ createMode: "demo" }));

    store.dispatch(nextStepRequested());
    expect(selectDemoCurrentStep(store.getState())).toEqual("DEMO_SITE_NATURE_SELECTION");

    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_NATURE_SELECTION",
        answers: { siteNature: "FRICHE" },
      }),
    );
    expect(selectDemoCurrentStep(store.getState())).toEqual("DEMO_SITE_ACTIVITY_SELECTION");

    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_ACTIVITY_SELECTION",
        answers: { siteNature: "FRICHE", fricheActivity: "INDUSTRY" },
      }),
    );
    expect(selectDemoCurrentStep(store.getState())).toEqual("DEMO_SITE_ADDRESS");

    store.dispatch(
      stepCompletionRequested({ stepId: "DEMO_SITE_ADDRESS", answers: { address: ADDRESS } }),
    );
    expect(selectDemoCurrentStep(store.getState())).toEqual("DEMO_SITE_SURFACE_AREA");

    store.dispatch(
      stepCompletionRequested({
        stepId: "DEMO_SITE_SURFACE_AREA",
        answers: { surfaceArea: 15000 },
      }),
    );
    expect(selectDemoCurrentStep(store.getState())).toEqual("DEMO_CREATION_RESULT");

    await store.dispatch(demoSiteSaved());

    expect(selectDemoUseCaseContentWizardViewData(store.getState()).saveState).toEqual("success");
    expect(createSiteService._demoSites).toEqual([
      {
        id: demoSiteId(store),
        nature: "FRICHE",
        address: ADDRESS,
        surfaceArea: 15000,
        fricheActivity: "INDUSTRY",
      },
    ]);
  });
});
