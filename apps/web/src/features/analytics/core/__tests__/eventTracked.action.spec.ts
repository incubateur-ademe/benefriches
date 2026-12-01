import { describe, expect, it } from "vitest";

import { createStore } from "@/app/store/store";
import { InMemoryAnalytics } from "@/features/analytics/infrastructure/InMemoryAnalytics";
import { getTestAppDependencies } from "@/test/testAppDependencies";

import {
  demoSiteDisclaimerHidden,
  fricheFromCompatibilityEvaluationSaved,
  impactsAccuracyDisclaimerHidden,
  impactsExportDownloaded,
  impactsExportModalOpened,
  projectCreated,
  siteCreated,
} from "../analyticsEvents";
import { eventTracked } from "../eventTracked.action";

const setupStore = () => {
  const analyticsService = new InMemoryAnalytics();
  const store = createStore(getTestAppDependencies({ analyticsService }));
  return { store, analyticsService };
};

describe("eventTracked", () => {
  it("should track impactsExportModalOpened event", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(impactsExportModalOpened()));

    expect(analyticsService._events).toEqual([
      { category: "impacts-export", action: "modal-opened", name: "impacts-export-modal-opened" },
    ]);
  });

  it("should track impactsExportDownloaded event with export type", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(impactsExportDownloaded("pdf")));

    expect(analyticsService._events).toEqual([
      { category: "impacts-export", action: "downloaded", name: "impacts-export-downloaded-pdf" },
    ]);
  });

  it("should track demoSiteDisclaimerHidden event", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(demoSiteDisclaimerHidden()));

    expect(analyticsService._events).toEqual([
      {
        category: "site-page",
        action: "hide-express-site-disclaimer-clicked",
        name: "site-page/hide-express-site-disclaimer-clicked",
      },
    ]);
  });

  it("should track impactsAccuracyDisclaimerHidden event", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(impactsAccuracyDisclaimerHidden()));

    expect(analyticsService._events).toEqual([
      {
        category: "impacts-page",
        action: "hide-impacts-accuracy-disclaimer-clicked",
        name: "impacts-page/hide-impacts-accuracy-disclaimer-clicked",
      },
    ]);
  });

  it("should track fricheFromCompatibilityEvaluationSaved event", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(fricheFromCompatibilityEvaluationSaved()));

    expect(analyticsService._events).toEqual([
      {
        category: "reconversion-compatibility-evaluation-results",
        action: "save-friche-clicked",
        name: "save-friche-from-compatibility-evaluation-clicked",
      },
    ]);
  });

  it("keeps the express site-created event name for a demo site", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(siteCreated("demo")));

    expect(analyticsService._events).toEqual([
      { category: "site-creation", action: "created", name: "site-created-express" },
    ]);
  });

  it("keeps the express project-created event name for a demo project", async () => {
    const { store, analyticsService } = setupStore();

    await store.dispatch(eventTracked(projectCreated("demo")));

    expect(analyticsService._events).toEqual([
      { category: "project-creation", action: "created", name: "project-created-express" },
    ]);
  });
});
