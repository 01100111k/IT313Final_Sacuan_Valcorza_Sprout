import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { useNotificationContext } from "@/context/NotificationContext";
import { useAuth } from "@/hooks/useAuth";
import {
  clearTappedStockAlert,
  dismissStockAlerts,
  hasPhoneAlertPermission,
  phoneAlertsSupported,
  showStockAlerts,
  useTappedStockAlert,
} from "@/services/phoneAlertService";
import { usePhoneAlertStore } from "@/store/usePhoneAlertStore";
import {
  getNewStockAlerts,
  toSeenAlerts,
  type SeenAlerts,
} from "@/utils/stockAlerts";

// Sends new stock alerts to the phone while a seller is signed in.

export default function PhoneAlerts() {
  return phoneAlertsSupported ? <PhoneAlertListener /> : null;
}

function PhoneAlertListener() {
  const router = useRouter();
  const { userId } = useAuth();
  const { activeNotifications, preferences, loading, storageError } =
    useNotificationContext();

  const mountedRef = useRef(false);
  const seenRef = useRef<{ alerts: SeenAlerts; preferences: string } | null>(
    null,
  );

  // Another seller must not see these alerts after sign-out.

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      void dismissStockAlerts().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!userId || loading || storageError) return;

    const previous = seenRef.current;
    const preferenceKey = JSON.stringify(preferences);

    seenRef.current = {
      alerts: toSeenAlerts(activeNotifications),
      preferences: preferenceKey,
    };

    // Alerts found at startup, or brought back by a settings change, are not new.

    if (!previous || previous.preferences !== preferenceKey) return;

    const newAlerts = getNewStockAlerts(previous.alerts, activeNotifications);

    if (
      newAlerts.length === 0 ||
      !usePhoneAlertStore.getState().enabledFor[userId]
    ) {
      return;
    }

    const send = async () => {
      if ((await hasPhoneAlertPermission()) && mountedRef.current) {
        await showStockAlerts(newAlerts);
      }
    };

    send().catch((error) => {
      console.warn("Unable to show stock alert:", error);
    });
  }, [userId, activeNotifications, preferences, loading, storageError]);

  const tappedAlert = useTappedStockAlert();

  useEffect(() => {
    if (!tappedAlert) return;

    clearTappedStockAlert();
    router.navigate("/notifications");
  }, [tappedAlert, router]);

  return null;
}
