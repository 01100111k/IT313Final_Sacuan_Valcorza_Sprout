import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { AppNotification } from "@/types/notification";
import { PermissionBlockedError } from "@/utils/permissionAlert";

const CHANNEL_ID = "stock-alerts";
const ID_PREFIX = "stock-";
const MAX_SEPARATE_ALERTS = 3;

export const phoneAlertsSupported = Platform.OS !== "web";

// Without a handler, alerts stay hidden while the app is open.

if (phoneAlertsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function hasPhoneAlertPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function requestPhoneAlertPermission(): Promise<void> {
  // Android 13 and newer only ask after a channel exists.

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Stock alerts",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const permission = await Notifications.requestPermissionsAsync();

  if (permission.granted) return;

  if (permission.canAskAgain) {
    throw new Error(
      "Allow notifications to see stock alerts on your phone. Alerts still appear inside Sprout.",
    );
  }

  throw new PermissionBlockedError(
    "Notifications are blocked for Sprout. Allow them in your phone settings, then turn this on again.",
  );
}

async function show(id: string, title: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    // The same ID replaces the product's earlier message.
    identifier: ID_PREFIX + id,
    content: { title, body },
    trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
  });
}

export async function showStockAlerts(
  alerts: AppNotification[],
): Promise<void> {
  if (alerts.length > MAX_SEPARATE_ALERTS) {
    await show(
      "summary",
      "Stock alerts",
      `${alerts.length} products need restocking. Tap to see them.`,
    );
    return;
  }

  for (const alert of alerts) {
    await show(alert.id, alert.title, alert.message);
  }
}

export async function dismissStockAlerts(): Promise<void> {
  await Notifications.dismissAllNotificationsAsync();
}

// The stock alert that was tapped, including the one that opened the app.

export function useTappedStockAlert(): string | null {
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.identifier;

  return id?.startsWith(ID_PREFIX) ? id : null;
}

export function clearTappedStockAlert() {
  Notifications.clearLastNotificationResponse();
}
