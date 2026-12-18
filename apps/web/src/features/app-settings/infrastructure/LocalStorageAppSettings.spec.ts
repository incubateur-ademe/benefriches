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
  ] as const) {
    it(`falls back to the default settings when the stored value is ${description}`, () => {
      localStorage.setItem(APP_SETTINGS_STORAGE_KEY, storedValue);

      const appSettings = new LocalStorageAppSettings().getAll();

      expect(appSettings).toEqual(DEFAULT_APP_SETTINGS);
    });
  }

  it("reads back the settings it persisted", () => {
    const appSettingsService = new LocalStorageAppSettings();
    const appSettings = { ...DEFAULT_APP_SETTINGS, displayDemoSiteDisclaimer: false };

    appSettingsService.persist(appSettings);

    expect(new LocalStorageAppSettings().getAll()).toEqual(appSettings);
  });
});
