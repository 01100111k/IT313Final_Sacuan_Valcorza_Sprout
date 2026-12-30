import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useBusiness } from "./BusinessContext";

import { useAuth } from "../hooks/useAuth";

import type {
  AppNotification,
  NotificationPreferences,
  NotificationSummary,
} from "../types/notification";

import {
  createInitialNotificationData,
  loadNotificationData,
  saveNotificationData,
  type NotificationStorageData,
} from "../services/notificationService";

import {
  filterNotifications,
  getNotificationSummary,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  synchronizeStockNotifications,
} from "../utils/notificationUtils";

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

type NotificationProviderProps = {
  children: ReactNode;
};

type AccountNotificationProviderProps = {
  children: ReactNode;
  userId: string | null;
  authLoading: boolean;
};

type NotificationDataUpdater = (
  current: NotificationStorageData,
) => NotificationStorageData;

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

// Remount the notification provider
// whenever the seller account changes.

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { userId, loading } = useAuth();

  return (
    <AccountNotificationProvider
      key={userId ?? "signed-out"}
      userId={userId}
      authLoading={loading}
    >
      {children}
    </AccountNotificationProvider>
  );
}

function AccountNotificationProvider({
  children,
  userId,
  authLoading,
}: AccountNotificationProviderProps) {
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

  const dataRef = useRef(data);

  const productsRef = useRef(products);

  const readyRef = useRef(false);

  const mountedRef = useRef(false);

  const businessReadyRef = useRef(false);

  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const pendingWritesRef = useRef(0);

  const loadPromiseRef = useRef<Promise<void> | null>(null);

  // Keep the current seller's inventory available.

  useEffect(() => {
    productsRef.current = products;

    businessReadyRef.current =
      Boolean(userId) &&
      !authLoading &&
      !businessLoading &&
      !businessStorageError;
  }, [userId, authLoading, products, businessLoading, businessStorageError]);

  // Load seller-specific notifications.

  const initializeNotifications = useCallback((): Promise<void> => {
    if (authLoading) {
      return Promise.resolve();
    }

    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    if (!userId) {
      readyRef.current = false;

      const initialData = createInitialNotificationData();

      dataRef.current = initialData;

      if (mountedRef.current) {
        setData(initialData);
        setStorageError(null);
        setLoading(false);
      }

      return Promise.resolve();
    }

    const operation = (async () => {
      readyRef.current = false;

      if (mountedRef.current) {
        setLoading(true);
        setStorageError(null);
      }

      try {
        await queueRef.current;

        if (!mountedRef.current) {
          return;
        }

        const savedData = await loadNotificationData(userId);

        if (!mountedRef.current) {
          return;
        }

        dataRef.current = savedData;

        setData(savedData);

        readyRef.current = true;
      } catch (error) {
        readyRef.current = false;

        if (mountedRef.current) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to load notifications.";

          setStorageError(message);
        }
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
  }, [userId, authLoading]);

  // Initialize and clean up the provider.

  useEffect(() => {
    mountedRef.current = true;

    void initializeNotifications();

    return () => {
      mountedRef.current = false;
      readyRef.current = false;
    };
  }, [initializeNotifications]);

  // Serialize notification updates.

  const enqueueUpdate = useCallback(
    (updater: NotificationDataUpdater): Promise<void> => {
      if (
        !userId ||
        authLoading ||
        !mountedRef.current ||
        !readyRef.current ||
        loadPromiseRef.current
      ) {
        return Promise.reject(
          new Error("Seller notifications are not ready yet."),
        );
      }

      pendingWritesRef.current += 1;

      if (mountedRef.current) {
        setSaving(true);
      }

      const operation = queueRef.current.then(async () => {
        try {
          if (!mountedRef.current || !readyRef.current) {
            throw new Error("Seller notifications are unavailable.");
          }

          const current = dataRef.current;

          const next = updater(current);

          // Avoid unnecessary storage writes.

          if (
            next === current ||
            JSON.stringify(next) === JSON.stringify(current)
          ) {
            return;
          }

          const savedData = await saveNotificationData(
            userId,
            next,
            current.preferences,
          );

          if (!mountedRef.current) {
            return;
          }

          dataRef.current = savedData;

          setData(savedData);

          setStorageError(null);
        } catch (error) {
          // Require a fresh load after a failed save.

          readyRef.current = false;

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

      queueRef.current = operation.catch(() => undefined);

      return operation;
    },
    [userId, authLoading],
  );

  // Synchronize notifications with inventory.

  const refreshNotifications = useCallback(async (): Promise<void> => {
    if (
      !userId ||
      authLoading ||
      !mountedRef.current ||
      !readyRef.current ||
      !businessReadyRef.current ||
      loadPromiseRef.current
    ) {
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
  }, [userId, authLoading, enqueueUpdate]);

  // Automatically monitor inventory changes.

  useEffect(() => {
    if (
      !userId ||
      authLoading ||
      loading ||
      businessLoading ||
      businessStorageError ||
      storageError ||
      !readyRef.current
    ) {
      return;
    }

    void refreshNotifications().catch((error) => {
      console.error("Unable to synchronize notifications:", error);
    });
  }, [
    userId,
    authLoading,
    products,
    loading,
    businessLoading,
    businessStorageError,
    storageError,
    refreshNotifications,
  ]);

  // Mark one notification as read.

  const markAsRead = useCallback(
    async (notificationId: string): Promise<void> => {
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

  const markAllAsRead = useCallback(async (): Promise<void> => {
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

  // Update cloud notification preferences.

  const updatePreferences = useCallback(
    async (updates: Partial<NotificationPreferences>): Promise<void> => {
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

  const retryLoading = useCallback(async (): Promise<void> => {
    await initializeNotifications();

    if (mountedRef.current && readyRef.current) {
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

  // Prepare the shared context value.

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications: data.notifications,

      activeNotifications,

      unreadNotifications,

      preferences: data.preferences,

      summary,

      unreadCount: summary.unreadCount,

      loading: loading || authLoading || businessLoading,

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
      authLoading,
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

// Access the notification context.

export function useNotificationContext(): NotificationContextValue {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotificationContext must be used within NotificationProvider.",
    );
  }

  return context;
}
