import { afterEach, describe, expect, it } from "vitest";

import { DEFAULT_APP_SETTINGS } from "../core/appSettings";
import { LocalStorageAppSettings } from "./LocalStorageAppSettings";

const APP_SETTINGS_STORAGE_KEY = "benefriches/app-settings/v0";

describe("LocalStorageAppSettings", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("keeps the demo site disclaimer hidden when it was hidden before the express to demo rename", () => {
    localStorage.setItem(
      APP_SETTINGS_STORAGE_KEY,
      JSON.stringify({ displayExpressSiteDisclaimer: false }),
    );

    const appSettings = new LocalStorageAppSettings().getAll();

    expect(appSettings).toEqual({ ...DEFAULT_APP_SETTINGS, displayDemoSiteDisclaimer: false });
  });

  for (const [description, storedValue] of [
    ["invalid JSON", "{not json"],
    ["null", "null"],
    ["a JSON array", "[false, true]"],
    ["a string", '"no"'],
  ] as const) {
    it(`falls back to the default settings when the stored value is ${description}`, () => {
      localStorage.setItem(APP_SETTINGS_STORAGE_KEY, storedValue);

      const appSettings = new LocalStorageAppSettings().getAll();

      expect(appSettings).toEqual(DEFAULT_APP_SETTINGS);
    });
  }

  it("falls back to the default for a wrongly typed field and keeps the valid ones", () => {
    localStorage.setItem(
      APP_SETTINGS_STORAGE_KEY,
      JSON.stringify({ displayDemoSiteDisclaimer: "no", askForConfirmationOnStepRevert: false }),
    );

    const appSettings = new LocalStorageAppSettings().getAll();

    expect(appSettings).toEqual({ ...DEFAULT_APP_SETTINGS, askForConfirmationOnStepRevert: false });
  });

  it("falls back to the default for an onboarding date that is not an ISO date", () => {
    localStorage.setItem(
      APP_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        impactsOnboardingLastSeenAt: "yesterday",
        urbanSprawlComparisonOnboardingLastSeenAt: "2025-01-15T12:00:00.000Z",
      }),
    );

    const appSettings = new LocalStorageAppSettings().getAll();

    expect(appSettings).toEqual({
      ...DEFAULT_APP_SETTINGS,
      urbanSprawlComparisonOnboardingLastSeenAt: "2025-01-15T12:00:00.000Z",
    });
  });

  it("falls back to the default demo site disclaimer when the pre-rename value is wrongly typed", () => {
    localStorage.setItem(
      APP_SETTINGS_STORAGE_KEY,
      JSON.stringify({ displayExpressSiteDisclaimer: "no" }),
    );

    const appSettings = new LocalStorageAppSettings().getAll();

    expect(appSettings).toEqual(DEFAULT_APP_SETTINGS);
  });

  it("reads back the settings it persisted", () => {
    const appSettingsService = new LocalStorageAppSettings();
    const appSettings = {
      displayDemoSiteDisclaimer: false,
      displayImpactsAccuracyDisclaimer: false,
      askForConfirmationOnStepRevert: false,
      impactsOnboardingLastSeenAt: "2025-01-15T12:00:00.000Z",
      urbanSprawlComparisonOnboardingLastSeenAt: "2025-02-20T08:30:00.000Z",
    };

    appSettingsService.persist(appSettings);

    expect(new LocalStorageAppSettings().getAll()).toEqual(appSettings);
  });
});
