import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  AppNotification,
  NotificationPreferences,
} from "../types/notification";

import { DEFAULT_NOTIFICATION_PREFERENCES } from "../types/notification";

import { supabase } from "../lib/supabase";

import { getAccountStorageKey } from "../utils/accountStorage";

const STORAGE_VERSION = 1;

const RESOLVED_RETENTION_DAYS = 30;

const MAX_RESOLVED_NOTIFICATIONS = 100;

export type NotificationStorageData = {
  version: number;
  notifications: AppNotification[];
  preferences: NotificationPreferences;
};

export function createInitialNotificationData(): NotificationStorageData {
  return {
    version: STORAGE_VERSION,
    notifications: [],
    preferences: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
    },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNullableTimestamp(value: unknown): boolean {
  return value === null || isValidTimestamp(value);
}

function isValidQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isValidNotification(value: unknown): value is AppNotification {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    (value.type === "low_stock" || value.type === "out_of_stock") &&
    (value.priority === "warning" || value.priority === "critical") &&
    (value.status === "active" || value.status === "resolved") &&
    typeof value.title === "string" &&
    typeof value.message === "string" &&
    typeof value.productId === "string" &&
    value.productId.trim().length > 0 &&
    typeof value.productName === "string" &&
    (value.category === "Food" ||
      value.category === "Drinks" ||
      value.category === "Item") &&
    (value.imageUri === null || typeof value.imageUri === "string") &&
    isValidQuantity(value.stock) &&
    isValidQuantity(value.threshold) &&
    typeof value.isRead === "boolean" &&
    isValidTimestamp(value.createdAt) &&
    isValidTimestamp(value.updatedAt) &&
    isNullableTimestamp(value.readAt) &&
    isNullableTimestamp(value.resolvedAt)
  );
}

function normalizeNotificationPreferences(
  value: unknown,
): NotificationPreferences {
  const defaults = DEFAULT_NOTIFICATION_PREFERENCES;

  if (!isObject(value)) {
    return { ...defaults };
  }

  return {
    enabled:
      typeof value.enabled === "boolean" ? value.enabled : defaults.enabled,

    lowStockEnabled:
      typeof value.lowStockEnabled === "boolean"
        ? value.lowStockEnabled
        : defaults.lowStockEnabled,

    outOfStockEnabled:
      typeof value.outOfStockEnabled === "boolean"
        ? value.outOfStockEnabled
        : defaults.outOfStockEnabled,
  };
}

function removeDuplicateNotifications(
  notifications: AppNotification[],
): AppNotification[] {
  const unique = new Map<string, AppNotification>();

  for (const notification of notifications) {
    const existing = unique.get(notification.id);

    if (
      !existing ||
      Date.parse(notification.updatedAt) >= Date.parse(existing.updatedAt)
    ) {
      unique.set(notification.id, notification);
    }
  }

  return Array.from(unique.values());
}

function cleanupNotifications(
  notifications: AppNotification[],
): AppNotification[] {
  const unique = removeDuplicateNotifications(notifications);

  const cutoff = Date.now() - RESOLVED_RETENTION_DAYS * 24 * 60 * 60 * 1000;

  const active = unique.filter(
    (notification) => notification.status === "active",
  );

  const resolved = unique
    .filter((notification) => {
      if (notification.status !== "resolved") {
        return false;
      }

      const resolvedAt = Date.parse(
        notification.resolvedAt ?? notification.updatedAt,
      );

      return resolvedAt >= cutoff;
    })
    .sort(
      (a, b) =>
        Date.parse(b.resolvedAt ?? b.updatedAt) -
        Date.parse(a.resolvedAt ?? a.updatedAt),
    )
    .slice(0, MAX_RESOLVED_NOTIFICATIONS);

  return [...active, ...resolved];
}

// Verify the authenticated seller.

async function getSellerShopId(userId: string): Promise<string> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user || user.id !== userId || !user.email_confirmed_at) {
    throw new Error("Invalid seller session.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", userId)
    .single();

  if (profileError) {
    throw profileError;
  }

  if (!profile.onboarding_completed) {
    throw new Error("Seller onboarding is incomplete.");
  }

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", userId)
    .single();

  if (shopError) {
    throw shopError;
  }

  return shop.id;
}

// Load account-specific notifications
// and cloud notification preferences.

export async function loadNotificationData(
  userId: string,
): Promise<NotificationStorageData> {
  const storageKey = getAccountStorageKey(userId, "notifications");

  const shopId = await getSellerShopId(userId);

  const { data: settings, error } = await supabase
    .from("business_settings")
    .select(
      `
      notifications_enabled,
      low_stock_enabled,
      out_of_stock_enabled
    `,
    )
    .eq("shop_id", shopId)
    .single();

  if (error) {
    throw error;
  }

  const preferences: NotificationPreferences = {
    enabled: settings.notifications_enabled,

    lowStockEnabled: settings.low_stock_enabled,

    outOfStockEnabled: settings.out_of_stock_enabled,
  };

  const stored = await AsyncStorage.getItem(storageKey);

  let notifications: AppNotification[] = [];

  if (stored !== null) {
    const parsed: unknown = JSON.parse(stored);

    if (
      !isObject(parsed) ||
      parsed.version !== STORAGE_VERSION ||
      !Array.isArray(parsed.notifications)
    ) {
      throw new Error("Invalid notification storage data.");
    }

    notifications = cleanupNotifications(
      parsed.notifications.filter(isValidNotification),
    );
  }

  await getSellerShopId(userId);

  const data: NotificationStorageData = {
    version: STORAGE_VERSION,
    notifications,
    preferences,
  };

  await AsyncStorage.setItem(storageKey, JSON.stringify(data));

  return data;
}

// Save account-specific notifications.

export async function saveNotificationData(
  userId: string,
  data: NotificationStorageData,
  previousPreferences: NotificationPreferences,
): Promise<NotificationStorageData> {
  const storageKey = getAccountStorageKey(userId, "notifications");

  const preferences = normalizeNotificationPreferences(data.preferences);

  const updates: {
    notifications_enabled?: boolean;
    low_stock_enabled?: boolean;
    out_of_stock_enabled?: boolean;
  } = {};

  if (previousPreferences.enabled !== preferences.enabled) {
    updates.notifications_enabled = preferences.enabled;
  }

  if (previousPreferences.lowStockEnabled !== preferences.lowStockEnabled) {
    updates.low_stock_enabled = preferences.lowStockEnabled;
  }

  if (previousPreferences.outOfStockEnabled !== preferences.outOfStockEnabled) {
    updates.out_of_stock_enabled = preferences.outOfStockEnabled;
  }

  // Update only changed cloud preferences.

  if (Object.keys(updates).length > 0) {
    const shopId = await getSellerShopId(userId);

    const { error } = await supabase
      .from("business_settings")
      .update(updates)
      .eq("shop_id", shopId)
      .select("shop_id")
      .single();

    if (error) {
      throw error;
    }

    await getSellerShopId(userId);
  }

  const preparedData: NotificationStorageData = {
    version: STORAGE_VERSION,

    notifications: cleanupNotifications(data.notifications),

    preferences,
  };

  await AsyncStorage.setItem(storageKey, JSON.stringify(preparedData));

  return preparedData;
}

// Clear only the current seller's
// local notification records.

export async function clearNotificationData(userId: string): Promise<void> {
  await getSellerShopId(userId);

  await AsyncStorage.removeItem(getAccountStorageKey(userId, "notifications"));
}
