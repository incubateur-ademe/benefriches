import z from "zod";

import type { AppSettingsGateway } from "../core/AppSettingsGateway";
import type { AppSettings } from "../core/appSettings";
import { DEFAULT_APP_SETTINGS } from "../core/appSettings";

const APP_SETTINGS_STORAGE_KEY = "benefriches/app-settings/v0";

const onboardingLastSeenAtSchema = z.iso.datetime({ offset: true }).nullable();

// Each field is validated on its own: a missing or invalid field falls back to its default, the others are kept.
const storedAppSettingsSchema = z
  .object({
    displayDemoSiteDisclaimer: z.boolean().optional().catch(undefined),
    // Settings stored before the "express" → "demo" rename keep the demo site disclaimer under its old key.
    displayExpressSiteDisclaimer: z.boolean().optional().catch(undefined),
    displayImpactsAccuracyDisclaimer: z
      .boolean()
      .catch(DEFAULT_APP_SETTINGS.displayImpactsAccuracyDisclaimer),
    askForConfirmationOnStepRevert: z
      .boolean()
      .catch(DEFAULT_APP_SETTINGS.askForConfirmationOnStepRevert),
    impactsOnboardingLastSeenAt: onboardingLastSeenAtSchema.catch(
      DEFAULT_APP_SETTINGS.impactsOnboardingLastSeenAt,
    ),
    urbanSprawlComparisonOnboardingLastSeenAt: onboardingLastSeenAtSchema.catch(
      DEFAULT_APP_SETTINGS.urbanSprawlComparisonOnboardingLastSeenAt,
    ),
  })
  .transform(
    ({ displayDemoSiteDisclaimer, displayExpressSiteDisclaimer, ...appSettings }): AppSettings => ({
      ...appSettings,
      displayDemoSiteDisclaimer:
        displayDemoSiteDisclaimer ??
        displayExpressSiteDisclaimer ??
        DEFAULT_APP_SETTINGS.displayDemoSiteDisclaimer,
    }),
  );

const parseJson = (rawValue: string): unknown => {
  try {
    return JSON.parse(rawValue);
  } catch {
    return undefined;
  }
};

export class LocalStorageAppSettings implements AppSettingsGateway {
  // A corrupt stored value must not prevent the app from booting: it is read when the store is created.
  getAll(): AppSettings {
    const rawValue = localStorage.getItem(APP_SETTINGS_STORAGE_KEY);
    if (rawValue === null) return { ...DEFAULT_APP_SETTINGS };

    const result = storedAppSettingsSchema.safeParse(parseJson(rawValue));
    return result.success ? result.data : { ...DEFAULT_APP_SETTINGS };
  }

  persist(appSettings: AppSettings) {
    localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
  }
}
