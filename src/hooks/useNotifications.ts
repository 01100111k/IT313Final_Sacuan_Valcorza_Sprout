import { useCallback, useMemo, useState } from "react";

import { useNotificationContext } from "../context/NotificationContext";

import type { NotificationFilter } from "../types/notification";

import {
    filterNotifications,
    findActiveProductNotification,
    findNotificationById,
} from "../utils/notificationUtils";

// Hook options.

type UseNotificationsOptions = {
  initialFilter?: NotificationFilter;
};

// Custom notification hook.

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { initialFilter = "all" } = options;

  const {
    notifications,
    activeNotifications,
    unreadNotifications,
    preferences,
    summary,
    unreadCount,
    loading,
    saving,
    storageError,
    markAsRead,
    markAllAsRead,
    updatePreferences,
    refreshNotifications,
    retryLoading,
  } = useNotificationContext();

  // Current notification filter.

  const [filter, setFilter] = useState<NotificationFilter>(initialFilter);

  // Get notifications based on
  // the selected filter.

  const filteredNotifications = useMemo(
    () => filterNotifications(notifications, filter),
    [notifications, filter],
  );

  // Get low-stock notifications.

  const lowStockNotifications = useMemo(
    () =>
      activeNotifications.filter(
        (notification) => notification.type === "low_stock",
      ),
    [activeNotifications],
  );

  // Get out-of-stock notifications.

  const outOfStockNotifications = useMemo(
    () =>
      activeNotifications.filter(
        (notification) => notification.type === "out_of_stock",
      ),
    [activeNotifications],
  );

  // Change the notification filter.

  const changeFilter = useCallback((nextFilter: NotificationFilter) => {
    setFilter(nextFilter);
  }, []);

  // Show all active notifications.

  const showAllNotifications = useCallback(() => {
    setFilter("all");
  }, []);

  // Show unread notifications.

  const showUnreadNotifications = useCallback(() => {
    setFilter("unread");
  }, []);

  // Reset the notification filter.

  const resetFilter = useCallback(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  // Find a notification by ID.

  const getNotificationById = useCallback(
    (notificationId: string) => {
      return findNotificationById(notifications, notificationId);
    },
    [notifications],
  );

  // Find an active notification
  // associated with a product.

  const getProductNotification = useCallback(
    (productId: string) => {
      return findActiveProductNotification(notifications, productId);
    },
    [notifications],
  );

  // Notification availability.

  const hasNotifications = activeNotifications.length > 0;

  const hasUnreadNotifications = unreadCount > 0;

  const hasFilteredNotifications = filteredNotifications.length > 0;

  const hasLowStockNotifications = lowStockNotifications.length > 0;

  const hasOutOfStockNotifications = outOfStockNotifications.length > 0;

  // Dashboard notification badge.

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  // Return notification data
  // and reusable actions.

  return {
    // Loading and storage states.

    loading,

    saving,

    storageError,

    // Notification records.

    notifications,

    activeNotifications,

    unreadNotifications,

    filteredNotifications,

    lowStockNotifications,

    outOfStockNotifications,

    // Notification summary.

    summary,

    unreadCount,

    badgeLabel,

    totalCount: summary.totalCount,

    readCount: summary.readCount,

    lowStockCount: summary.lowStockCount,

    outOfStockCount: summary.outOfStockCount,

    resolvedCount: summary.resolvedCount,

    // Availability indicators.

    hasNotifications,

    hasUnreadNotifications,

    hasFilteredNotifications,

    hasLowStockNotifications,

    hasOutOfStockNotifications,

    // Filter controls.

    filter,

    changeFilter,

    showAllNotifications,

    showUnreadNotifications,

    resetFilter,

    // Notification actions.

    markAsRead,

    markAllAsRead,

    getNotificationById,

    getProductNotification,

    refreshNotifications,

    retryLoading,

    // Notification preferences.

    preferences,

    updatePreferences,
  };
}

export default useNotifications;
