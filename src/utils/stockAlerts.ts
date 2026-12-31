import type { AppNotification, NotificationType } from "@/types/notification";

export type SeenAlerts = Map<string, NotificationType>;

export function toSeenAlerts(alerts: AppNotification[]): SeenAlerts {
  return new Map(alerts.map((alert) => [alert.id, alert.type]));
}

// Unread alerts that are new, or went from low stock to out of stock.

export function getNewStockAlerts(
  seen: SeenAlerts,
  alerts: AppNotification[],
): AppNotification[] {
  return alerts.filter((alert) => {
    if (alert.isRead) return false;

    const previousType = seen.get(alert.id);

    return (
      !previousType ||
      (previousType === "low_stock" && alert.type === "out_of_stock")
    );
  });
}
