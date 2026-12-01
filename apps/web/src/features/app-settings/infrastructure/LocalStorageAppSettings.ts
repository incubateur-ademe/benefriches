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

export class LocalStorageAppSettings implements AppSettingsGateway {
  getAll(): AppSettings {
    const fromLocalStorage = localStorage.getItem(APP_SETTINGS_STORAGE_KEY);

    const appSettings = fromLocalStorage
      ? fromStoredAppSettings(JSON.parse(fromLocalStorage) as StoredAppSettings)
      : {};
    return { ...DEFAULT_APP_SETTINGS, ...appSettings };
  }

  persist(appSettings: AppSettings) {
    localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(appSettings));
  }
}
