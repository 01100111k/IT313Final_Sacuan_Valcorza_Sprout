import AsyncStorage from "@react-native-async-storage/async-storage";

import { DEFAULT_APP_SETTINGS, type AppSettings } from "../types/settings";

import { supabase } from "../lib/supabase";

import { getAccountStorageKey } from "../utils/accountStorage";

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

// Normalize profile image URI.

function normalizeAvatarUri(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const uri = value.trim();

  return uri.length > 0 ? uri : null;
}

// Normalize default low-stock threshold.

function normalizeThreshold(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fallback;
  }

  return value;
}

// Validate and normalize settings.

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

// Import existing demo profile.
//
// Temporarily retained for compatibility.
// Real seller accounts do not use this function.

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

// Save demo application settings.
//
// Temporarily retained until SettingsContext
// is connected to authenticated seller storage.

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

// Load demo application settings.
//
// Temporarily retained for compatibility.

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

  // Validate stored structure.

  if (!isRecord(parsedData) || !isRecord(parsedData.settings)) {
    throw new Error("Saved settings have an invalid format.");
  }

  // Check storage version.

  if (parsedData.version !== SETTINGS_VERSION) {
    throw new Error("The saved settings version is not supported.");
  }

  return normalizeSettings(parsedData.settings);
}

// Reset demo settings while preserving
// the current seller profile.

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

// Remove only the demo settings record.

export async function clearSettings(): Promise<void> {
  await AsyncStorage.removeItem(SETTINGS_STORAGE_KEY);
}

// ==================================================
// AUTHENTICATED SELLER SETTINGS
// ==================================================

// Load real seller settings from Supabase
// and cache them using account-specific storage.

export async function loadSellerSettings(userId: string): Promise<AppSettings> {
  const storageKey = getAccountStorageKey(userId, "settings");

  // Verify the authenticated seller.

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user || user.id !== userId) {
    throw new Error("Invalid seller session.");
  }

  if (!user.email_confirmed_at) {
    throw new Error("Email verification is required.");
  }

  // Load seller profile.

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, name, onboarding_completed")
    .eq("id", userId)
    .single();

  if (profileError) {
    throw profileError;
  }

  if (!profile.onboarding_completed) {
    throw new Error("Seller onboarding is incomplete.");
  }

  // Load seller's own shop.

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id, name, address, contact_number, email")
    .eq("owner_id", userId)
    .single();

  if (shopError) {
    throw shopError;
  }

  // Load business preferences.

  const { data: business, error: businessError } = await supabase
    .from("business_settings")
    .select(
      `
      default_low_stock_threshold,
      show_shop_address,
      show_contact_number,
      show_shop_email,
      show_seller_name,
      receipt_footer
    `,
    )
    .eq("shop_id", shop.id)
    .single();

  if (businessError) {
    throw businessError;
  }

  // Convert database fields into app settings.

  const settings = normalizeSettings({
    profile: {
      name: profile.name,

      email: user.email ?? "",

      avatarUri: null,
    },

    shop: {
      name: shop.name,

      address: shop.address ?? "",

      contactNumber: shop.contact_number ?? "",

      email: shop.email ?? "",
    },

    receipt: {
      showShopAddress: business.show_shop_address,

      showContactNumber: business.show_contact_number,

      showShopEmail: business.show_shop_email,

      showSellerName: business.show_seller_name,

      footerMessage: business.receipt_footer,
    },

    business: {
      currency: "PHP",

      paymentMethod: "cash",

      defaultLowStockThreshold: business.default_low_stock_threshold,
    },
  });

  // Confirm the authenticated account
  // has not changed during loading.

  const {
    data: { user: currentUser },
    error: currentUserError,
  } = await supabase.auth.getUser();

  if (currentUserError || currentUser?.id !== userId) {
    throw new Error("The seller session has changed.");
  }

  // Prepare account-specific storage data.

  const storageData: SettingsStorageData = {
    version: SETTINGS_VERSION,

    settings,
  };

  // Cache settings under the seller's own account.

  await AsyncStorage.setItem(storageKey, JSON.stringify(storageData));

  return settings;
}

export async function saveSellerSettings(
  userId: string,
  current: AppSettings,
  next: AppSettings,
): Promise<AppSettings> {
  const storageKey = getAccountStorageKey(userId, "settings");

  const verifySeller = async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) throw error;

    if (!user || user.id !== userId || !user.email_confirmed_at) {
      throw new Error("Invalid seller session.");
    }

    return user;
  };

  const user = await verifySeller();

  const threshold = next.business.defaultLowStockThreshold;

  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 2147483647) {
    throw new Error("Invalid low-stock threshold.");
  }

  const normalized = normalizeSettings(next);

  // Account email cannot be changed through settings.

  normalized.profile.email = user.email ?? "";

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, onboarding_completed")
    .eq("id", userId)
    .single();

  if (profileError) throw profileError;

  if (!profile.onboarding_completed) {
    throw new Error("Seller onboarding is incomplete.");
  }

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", userId)
    .single();

  if (shopError) throw shopError;

  // Update seller name only when changed.

  if (current.profile.name !== normalized.profile.name) {
    await verifySeller();

    const { error } = await supabase
      .from("profiles")
      .update({
        name: normalized.profile.name,
      })
      .eq("id", userId)
      .select("id")
      .single();

    if (error) throw error;
  }

  // Update shop details only when changed.

  if (JSON.stringify(current.shop) !== JSON.stringify(normalized.shop)) {
    await verifySeller();

    const { error } = await supabase
      .from("shops")
      .update({
        name: normalized.shop.name,
        address: normalized.shop.address || null,
        contact_number: normalized.shop.contactNumber || null,
        email: normalized.shop.email || null,
      })
      .eq("id", shop.id)
      .eq("owner_id", userId)
      .select("id")
      .single();

    if (error) throw error;
  }

  // Update receipt and business preferences.

  if (
    JSON.stringify(current.receipt) !== JSON.stringify(normalized.receipt) ||
    JSON.stringify(current.business) !== JSON.stringify(normalized.business)
  ) {
    await verifySeller();

    const { error } = await supabase
      .from("business_settings")
      .update({
        show_shop_address: normalized.receipt.showShopAddress,

        show_contact_number: normalized.receipt.showContactNumber,

        show_shop_email: normalized.receipt.showShopEmail,

        show_seller_name: normalized.receipt.showSellerName,

        receipt_footer: normalized.receipt.footerMessage,

        default_low_stock_threshold:
          normalized.business.defaultLowStockThreshold,
      })
      .eq("shop_id", shop.id)
      .select("shop_id")
      .single();

    if (error) throw error;
  }

  await verifySeller();

  // Save the seller's local cache.

  const storageData: SettingsStorageData = {
    version: SETTINGS_VERSION,
    settings: normalized,
  };

  await AsyncStorage.setItem(storageKey, JSON.stringify(storageData));

  return normalized;
}
