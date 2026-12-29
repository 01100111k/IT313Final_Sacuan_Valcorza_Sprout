import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEFAULT_APP_SETTINGS, type AppSettings } from "../types/settings";

// Storage configuration.

const SETTINGS_STORAGE_KEY = "sprout:demo-settings-v1";

const DEMO_PROFILE_STORAGE_KEY = "sprout:demo-profile";

const SETTINGS_VERSION = 1;

// Stored settings structure.

export type SettingsStorageData = {
  version: number;
  settings: AppSettings;
};

// Create fresh default settings.

export function createDefaultSettings(): AppSettings {
  return {
    profile: {
      ...DEFAULT_APP_SETTINGS.profile,
    },

    shop: {
      ...DEFAULT_APP_SETTINGS.shop,
    },

    receipt: {
      ...DEFAULT_APP_SETTINGS.receipt,
    },

    business: {
      ...DEFAULT_APP_SETTINGS.business,
    },
  };
}

// Check whether a value is an object.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Normalize text values.

function normalizeString(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof value !== "string") {
    return fallback;
  }

  return value.trim().slice(0, maxLength);
}

// Normalize required text.

function normalizeRequiredString(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  const normalized = normalizeString(value, fallback, maxLength);

  return normalized || fallback;
}

// Normalize boolean values.

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

// Normalize the profile image URI.

function normalizeAvatarUri(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const uri = value.trim();

  return uri.length > 0 ? uri : null;
}

// Normalize the default low-stock threshold.

function normalizeThreshold(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fallback;
  }

  return value;
}

// Validate and normalize stored settings.

export function normalizeSettings(value: unknown): AppSettings {
  const defaults = createDefaultSettings();

  if (!isRecord(value)) {
    return defaults;
  }

  const profile = isRecord(value.profile) ? value.profile : {};

  const shop = isRecord(value.shop) ? value.shop : {};

  const receipt = isRecord(value.receipt) ? value.receipt : {};

  const business = isRecord(value.business) ? value.business : {};

  return {
    profile: {
      name: normalizeRequiredString(profile.name, defaults.profile.name, 50),

      email: normalizeString(profile.email, defaults.profile.email, 254),

      avatarUri: normalizeAvatarUri(profile.avatarUri),
    },

    shop: {
      name: normalizeRequiredString(shop.name, defaults.shop.name, 80),

      address: normalizeString(shop.address, defaults.shop.address, 200),

      contactNumber: normalizeString(
        shop.contactNumber,
        defaults.shop.contactNumber,
        30,
      ),

      email: normalizeString(shop.email, defaults.shop.email, 254),
    },

    receipt: {
      showShopAddress: normalizeBoolean(
        receipt.showShopAddress,
        defaults.receipt.showShopAddress,
      ),

      showContactNumber: normalizeBoolean(
        receipt.showContactNumber,
        defaults.receipt.showContactNumber,
      ),

      showShopEmail: normalizeBoolean(
        receipt.showShopEmail,
        defaults.receipt.showShopEmail,
      ),

      showSellerName: normalizeBoolean(
        receipt.showSellerName,
        defaults.receipt.showSellerName,
      ),

      footerMessage: normalizeString(
        receipt.footerMessage,
        defaults.receipt.footerMessage,
        200,
      ),
    },

    business: {
      currency: "PHP",

      paymentMethod: "cash",

      defaultLowStockThreshold: normalizeThreshold(
        business.defaultLowStockThreshold,
        defaults.business.defaultLowStockThreshold,
      ),
    },
  };
}

// Import the existing onboarding profile
// when settings are initialized for the first time.

async function importDemoProfile(settings: AppSettings): Promise<AppSettings> {
  const storedProfile = await AsyncStorage.getItem(DEMO_PROFILE_STORAGE_KEY);

  if (!storedProfile) {
    return settings;
  }

  let parsedProfile: unknown;

  try {
    parsedProfile = JSON.parse(storedProfile);
  } catch {
    return settings;
  }

  if (!isRecord(parsedProfile)) {
    return settings;
  }

  return normalizeSettings({
    ...settings,

    profile: {
      ...settings.profile,

      name: parsedProfile.name,

      email: parsedProfile.email,

      avatarUri: parsedProfile.avatarUri,
    },
  });
}

// Save application settings.

export async function saveSettings(
  settings: AppSettings,
): Promise<AppSettings> {
  const normalized = normalizeSettings(settings);

  const data: SettingsStorageData = {
    version: SETTINGS_VERSION,
    settings: normalized,
  };

  await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(data));

  return normalized;
}

// Load application settings.

export async function loadSettings(): Promise<AppSettings> {
  const storedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);

  // First-time initialization.

  if (!storedSettings) {
    const defaults = createDefaultSettings();

    const initializedSettings = await importDemoProfile(defaults);

    return saveSettings(initializedSettings);
  }

  // Parse existing settings.

  let parsedData: unknown;

  try {
    parsedData = JSON.parse(storedSettings);
  } catch {
    throw new Error("Saved settings could not be read.");
  }

  // Validate the stored structure.

  if (!isRecord(parsedData) || !isRecord(parsedData.settings)) {
    throw new Error("Saved settings have an invalid format.");
  }

  // Check the storage version.

  if (parsedData.version !== SETTINGS_VERSION) {
    throw new Error("The saved settings version is not supported.");
  }

  return normalizeSettings(parsedData.settings);
}

// Reset settings to their default values.
// Preserve the current seller profile.

export async function resetSettings(
  currentSettings: AppSettings,
): Promise<AppSettings> {
  const defaults = createDefaultSettings();

  return saveSettings({
    ...defaults,

    profile: {
      ...currentSettings.profile,
    },
  });
}

// Remove only the saved settings record.
// Does not remove products, sales, or notifications.

export async function clearSettings(): Promise<void> {
  await AsyncStorage.removeItem(SETTINGS_STORAGE_KEY);
}
