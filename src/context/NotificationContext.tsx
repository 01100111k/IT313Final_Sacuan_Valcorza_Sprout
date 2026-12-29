import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import type { ReactNode } from "react";

import { useBusiness } from "./BusinessContext";

import type {
    AppNotification,
    NotificationPreferences,
    NotificationSummary,
} from "../types/notification";

import {
    createInitialNotificationData,
    loadNotificationData,
    saveNotificationData,
} from "../services/notificationService";

import type { NotificationStorageData } from "../services/notificationService";

import {
    filterNotifications,
    getNotificationSummary,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    synchronizeStockNotifications,
} from "../utils/notificationUtils";

// Context structure.

type NotificationContextValue = {
  notifications: AppNotification[];

  activeNotifications: AppNotification[];

  unreadNotifications: AppNotification[];

  preferences: NotificationPreferences;

  summary: NotificationSummary;

  unreadCount: number;

  loading: boolean;

  saving: boolean;

  storageError: string | null;

  markAsRead: (notificationId: string) => Promise<void>;

  markAllAsRead: () => Promise<void>;

  updatePreferences: (
    preferences: Partial<NotificationPreferences>,
  ) => Promise<void>;

  refreshNotifications: () => Promise<void>;

  retryLoading: () => Promise<void>;
};

// Provider props.

type NotificationProviderProps = {
  children: ReactNode;
};

// Storage update function.

type NotificationDataUpdater = (
  current: NotificationStorageData,
) => NotificationStorageData;

// Create context.

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

// Notification provider.

export function NotificationProvider({ children }: NotificationProviderProps) {
  const {
    products,
    loading: businessLoading,
    storageError: businessStorageError,
  } = useBusiness();

  const [data, setData] = useState<NotificationStorageData>(
    createInitialNotificationData,
  );

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [storageError, setStorageError] = useState<string | null>(null);

  // References prevent stale data
  // during asynchronous operations.

  const dataRef = useRef(data);

  const productsRef = useRef(products);

  const readyRef = useRef(false);

  const mountedRef = useRef(false);

  const businessReadyRef = useRef(false);

  // Serialize storage operations to
  // prevent overlapping writes.

  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const pendingWritesRef = useRef(0);

  const loadPromiseRef = useRef<Promise<void> | null>(null);

  // Keep the latest inventory available.

  useEffect(() => {
    productsRef.current = products;

    businessReadyRef.current = !businessLoading && !businessStorageError;
  }, [products, businessLoading, businessStorageError]);

  // Load saved notifications.

  const initializeNotifications = useCallback((): Promise<void> => {
    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    const operation = (async () => {
      readyRef.current = false;

      if (mountedRef.current) {
        setLoading(true);
        setStorageError(null);
      }

      try {
        await queueRef.current;

        const savedData = await loadNotificationData();

        if (!mountedRef.current) {
          return;
        }

        dataRef.current = savedData;

        setData(savedData);

        readyRef.current = true;
      } catch (error) {
        if (!mountedRef.current) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Unable to load notifications.";

        setStorageError(message);
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    })();

    loadPromiseRef.current = operation;

    void operation.finally(() => {
      loadPromiseRef.current = null;
    });

    return operation;
  }, []);

  // Initialize on application startup.

  useEffect(() => {
    mountedRef.current = true;

    void initializeNotifications();

    return () => {
      mountedRef.current = false;
      readyRef.current = false;
    };
  }, [initializeNotifications]);

  // Queue notification updates.

  const enqueueUpdate = useCallback(
    (updater: NotificationDataUpdater): Promise<void> => {
      if (!readyRef.current) {
        return Promise.reject(new Error("Notifications are not ready yet."));
      }

      pendingWritesRef.current += 1;

      if (mountedRef.current) {
        setSaving(true);
      }

      const operation = queueRef.current.then(async () => {
        try {
          if (!readyRef.current) {
            throw new Error("Notifications are not ready yet.");
          }

          const current = dataRef.current;

          const next = updater(current);

          // Avoid unnecessary writes.

          if (next === current) {
            return;
          }

          const savedData = await saveNotificationData(next);

          dataRef.current = savedData;

          if (mountedRef.current) {
            setData(savedData);
            setStorageError(null);
          }
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to update notifications.";

          if (mountedRef.current) {
            setStorageError(message);
          }

          throw error;
        } finally {
          pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);

          if (mountedRef.current) {
            setSaving(pendingWritesRef.current > 0);
          }
        }
      });

      // Keep the queue usable even
      // when a previous operation fails.

      queueRef.current = operation.catch(() => {
        // Error is handled by caller.
      });

      return operation;
    },
    [],
  );

  // Synchronize with actual inventory.

  const refreshNotifications = useCallback(async () => {
    if (!readyRef.current || !businessReadyRef.current) {
      return;
    }

    await enqueueUpdate((current) => {
      if (!businessReadyRef.current) {
        return current;
      }

      const updatedNotifications = synchronizeStockNotifications(
        productsRef.current,

        current.notifications,

        current.preferences,
      );

      if (updatedNotifications === current.notifications) {
        return current;
      }

      return {
        ...current,

        notifications: updatedNotifications,
      };
    });
  }, [enqueueUpdate]);

  // Automatically monitor inventory.

  useEffect(() => {
    if (
      loading ||
      businessLoading ||
      businessStorageError ||
      !readyRef.current
    ) {
      return;
    }

    void refreshNotifications().catch((error) => {
      console.error("Unable to synchronize notifications:", error);
    });
  }, [
    products,
    loading,
    businessLoading,
    businessStorageError,
    refreshNotifications,
  ]);

  // Mark one notification as read.

  const markAsRead = useCallback(
    async (notificationId: string) => {
      await enqueueUpdate((current) => {
        const updated = markNotificationAsRead(
          current.notifications,

          notificationId,
        );

        if (updated === current.notifications) {
          return current;
        }

        return {
          ...current,

          notifications: updated,
        };
      });
    },
    [enqueueUpdate],
  );

  // Mark all notifications as read.

  const markAllAsRead = useCallback(async () => {
    await enqueueUpdate((current) => {
      const updated = markAllNotificationsAsRead(current.notifications);

      if (updated === current.notifications) {
        return current;
      }

      return {
        ...current,

        notifications: updated,
      };
    });
  }, [enqueueUpdate]);

  // Update notification preferences.

  const updatePreferences = useCallback(
    async (updates: Partial<NotificationPreferences>) => {
      await enqueueUpdate((current) => {
        const preferences: NotificationPreferences = {
          enabled: updates.enabled ?? current.preferences.enabled,

          lowStockEnabled:
            updates.lowStockEnabled ?? current.preferences.lowStockEnabled,

          outOfStockEnabled:
            updates.outOfStockEnabled ?? current.preferences.outOfStockEnabled,
        };

        const updatedNotifications = businessReadyRef.current
          ? synchronizeStockNotifications(
              productsRef.current,

              current.notifications,

              preferences,
            )
          : current.notifications;

        return {
          ...current,

          preferences,

          notifications: updatedNotifications,
        };
      });
    },
    [enqueueUpdate],
  );

  // Retry loading after an error.

  const retryLoading = useCallback(async () => {
    await initializeNotifications();

    if (readyRef.current) {
      await refreshNotifications();
    }
  }, [initializeNotifications, refreshNotifications]);

  // Calculate active notifications.

  const activeNotifications = useMemo(
    () => filterNotifications(data.notifications, "all"),
    [data.notifications],
  );

  // Calculate unread notifications.

  const unreadNotifications = useMemo(
    () => filterNotifications(data.notifications, "unread"),
    [data.notifications],
  );

  // Calculate notification summary.

  const summary = useMemo(
    () => getNotificationSummary(data.notifications),
    [data.notifications],
  );

  // Prepare context value.

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications: data.notifications,

      activeNotifications,

      unreadNotifications,

      preferences: data.preferences,

      summary,

      unreadCount: summary.unreadCount,

      loading: loading || businessLoading,

      saving,

      storageError: storageError ?? businessStorageError,

      markAsRead,

      markAllAsRead,

      updatePreferences,

      refreshNotifications,

      retryLoading,
    }),
    [
      data,
      activeNotifications,
      unreadNotifications,
      summary,
      loading,
      businessLoading,
      saving,
      storageError,
      businessStorageError,
      markAsRead,
      markAllAsRead,
      updatePreferences,
      refreshNotifications,
      retryLoading,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// Access notification context.

export function useNotificationContext(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotificationContext must be used within NotificationProvider.",
    );
  }

  return context;
}
