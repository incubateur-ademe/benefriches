import type { AppSettingsGateway } from "../core/AppSettingsGateway";
import type { AppSettings } from "../core/appSettings";
import { DEFAULT_APP_SETTINGS } from "../core/appSettings";

const APP_SETTINGS_STORAGE_KEY = "benefriches/app-settings/v0";

// Settings stored before the "express" → "demo" rename keep the demo site disclaimer under its old key.
type StoredAppSettings = Partial<AppSettings> & { displayExpressSiteDisclaimer?: boolean };

const fromStoredAppSettings = ({
  displayExpressSiteDisclaimer,
  ...appSettings
}: StoredAppSettings): Partial<AppSettings> =>
  displayExpressSiteDisclaimer === undefined || appSettings.displayDemoSiteDisclaimer !== undefined
    ? appSettings
    : { ...appSettings, displayDemoSiteDisclaimer: displayExpressSiteDisclaimer };

// A corrupt stored value must not prevent the app from booting: it is read when the store is created.
const parseStoredAppSettings = (rawValue: string | null): StoredAppSettings => {
  if (!rawValue) return {};
  try {
    const parsed: unknown = JSON.parse(rawValue);
    return typeof parsed === "object" && parsed !== null ? (parsed as StoredAppSettings) : {};
  } catch {
    return {};
  }
};

export class LocalStorageAppSettings implements AppSettingsGateway {
  getAll(): AppSettings {
    const appSettings = fromStoredAppSettings(
      parseStoredAppSettings(localStorage.getItem(APP_SETTINGS_STORAGE_KEY)),
    );
    return { ...DEFAULT_APP_SETTINGS, ...appSettings };
  }

  persist(appSettings: AppSettings) {
    localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
  }
}
