import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
    AppNotification,
    NotificationPreferences,
} from "../types/notification";

import { DEFAULT_NOTIFICATION_PREFERENCES } from "../types/notification";

// Local storage configuration.

const STORAGE_KEY = "sprout:demo-notifications-v1";

const STORAGE_VERSION = 1;

// Keep resolved notifications
// for a maximum of 30 days.

const RESOLVED_RETENTION_DAYS = 30;

// Maximum number of resolved
// notifications to retain.

const MAX_RESOLVED_NOTIFICATIONS = 100;

// Stored notification structure.

export type NotificationStorageData = {
  version: number;

  notifications: AppNotification[];

  preferences: NotificationPreferences;
};

// Create initial notification data.

export function createInitialNotificationData(): NotificationStorageData {
  return {
    version: STORAGE_VERSION,

    notifications: [],

    preferences: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
    },
  };
}

// Check whether a value is an object.

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Validate a timestamp.

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
}

// Validate a nullable timestamp.

function isNullableTimestamp(value: unknown): boolean {
  return value === null || isValidTimestamp(value);
}

// Validate stock quantities.

function isValidQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

// Validate a stored notification.

export function isValidNotification(value: unknown): value is AppNotification {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    (value.type === "low_stock" || value.type === "out_of_stock") &&
    (value.priority === "warning" || value.priority === "critical") &&
    (value.status === "active" || value.status === "resolved") &&
    typeof value.title === "string" &&
    typeof value.message === "string" &&
    typeof value.productId === "string" &&
    value.productId.length > 0 &&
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

// Normalize notification preferences.
//
// Missing or invalid preference values
// use their default settings.

export function normalizeNotificationPreferences(
  value: unknown,
): NotificationPreferences {
  if (!isObject(value)) {
    return {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
    };
  }

  return {
    enabled:
      typeof value.enabled === "boolean"
        ? value.enabled
        : DEFAULT_NOTIFICATION_PREFERENCES.enabled,

    lowStockEnabled:
      typeof value.lowStockEnabled === "boolean"
        ? value.lowStockEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.lowStockEnabled,

    outOfStockEnabled:
      typeof value.outOfStockEnabled === "boolean"
        ? value.outOfStockEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.outOfStockEnabled,
  };
}

// Remove duplicate notification IDs.

export function removeDuplicateNotifications(
  notifications: AppNotification[],
): AppNotification[] {
  const unique = new Map<string, AppNotification>();

  notifications.forEach((notification) => {
    const existing = unique.get(notification.id);

    if (!existing) {
      unique.set(notification.id, notification);

      return;
    }

    const existingTime = new Date(existing.updatedAt).getTime();

    const incomingTime = new Date(notification.updatedAt).getTime();

    if (incomingTime >= existingTime) {
      unique.set(notification.id, notification);
    }
  });

  return Array.from(unique.values());
}

// Clean up old resolved notifications.
//
// Active notifications are always retained.

export function cleanupNotifications(
  notifications: AppNotification[],

  referenceDate: Date = new Date(),
): AppNotification[] {
  const uniqueNotifications = removeDuplicateNotifications(notifications);

  const retentionMilliseconds = RESOLVED_RETENTION_DAYS * 24 * 60 * 60 * 1000;

  const cutoff = referenceDate.getTime() - retentionMilliseconds;

  const active = uniqueNotifications.filter(
    (notification) => notification.status === "active",
  );

  const resolved = uniqueNotifications
    .filter((notification) => {
      if (notification.status !== "resolved") {
        return false;
      }

      const resolvedTime = new Date(
        notification.resolvedAt ?? notification.updatedAt,
      ).getTime();

      return !Number.isNaN(resolvedTime) && resolvedTime >= cutoff;
    })
    .sort(
      (first, second) =>
        new Date(second.resolvedAt ?? second.updatedAt).getTime() -
        new Date(first.resolvedAt ?? first.updatedAt).getTime(),
    )
    .slice(0, MAX_RESOLVED_NOTIFICATIONS);

  return [...active, ...resolved];
}

// Load notifications and preferences
// from local storage.

export async function loadNotificationData(): Promise<NotificationStorageData> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);

    // First application launch.

    if (stored === null) {
      return createInitialNotificationData();
    }

    const parsed: unknown = JSON.parse(stored);

    if (!isObject(parsed)) {
      throw new Error("Invalid notification storage data.");
    }

    if (parsed.version !== STORAGE_VERSION) {
      throw new Error("Unsupported notification storage version.");
    }

    if (!Array.isArray(parsed.notifications)) {
      throw new Error("Invalid notification records.");
    }

    // Keep valid notification records.

    const validNotifications = parsed.notifications.filter(isValidNotification);

    const notifications = cleanupNotifications(validNotifications);

    const preferences = normalizeNotificationPreferences(parsed.preferences);

    return {
      version: STORAGE_VERSION,

      notifications,

      preferences,
    };
  } catch (error) {
    console.error("Unable to load Sprout notifications:", error);

    throw new Error("Unable to load saved notifications. Please try again.");
  }
}

// Save notifications and preferences
// to local storage.

export async function saveNotificationData(
  data: NotificationStorageData,
): Promise<NotificationStorageData> {
  try {
    const cleanedNotifications = cleanupNotifications(data.notifications);

    const normalizedPreferences = normalizeNotificationPreferences(
      data.preferences,
    );

    const preparedData: NotificationStorageData = {
      version: STORAGE_VERSION,

      notifications: cleanedNotifications,

      preferences: normalizedPreferences,
    };

    await AsyncStorage.setItem(
      STORAGE_KEY,

      JSON.stringify(preparedData),
    );

    return preparedData;
  } catch (error) {
    console.error("Unable to save Sprout notifications:", error);

    throw new Error("Unable to save notifications. Please try again.");
  }
}

// Clear notification storage.
//
// Reserved for future account reset
// or local data management functionality.
//
// This does not delete products or sales.

export async function clearNotificationData(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Unable to clear Sprout notifications:", error);

    throw new Error("Unable to clear saved notifications.");
  }
}
