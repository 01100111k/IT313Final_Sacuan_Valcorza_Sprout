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
import { AppState } from "react-native";

import { useBusiness } from "@/context/BusinessContext";
import { useAuth } from "@/hooks/useAuth";
import type {
  AppNotification,
  NotificationPreferences,
  NotificationSummary,
} from "@/types/notification";
import {
  createInitialNotificationData,
  loadNotificationData,
  markCloudNotificationsRead,
  updateCloudNotificationPreferences,
  type NotificationStorageData,
} from "@/services/notificationService";
import {
  filterNotifications,
  getNotificationSummary,
} from "@/utils/notificationUtils";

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

type NotificationMutation = (userId: string) => Promise<void>;

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined,
);

// Remount notification state whenever the signed-in account changes.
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

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to synchronize notifications. Please try again.";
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

  const mountedRef = useRef(false);
  const readyRef = useRef(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingWritesRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      readyRef.current = false;
    };
  }, []);

  // Serialize cloud reads and writes to avoid stale responses overwriting
  // newer state. Each service call validates the expected seller session.
  const enqueue = useCallback(
    (
      reconcile: boolean,
      mutation?: NotificationMutation,
    ): Promise<void> => {
      if (!userId || authLoading || !mountedRef.current) {
        return mutation
          ? Promise.reject(new Error("Seller notifications are not ready yet."))
          : Promise.resolve();
      }

      if (mutation && !readyRef.current) {
        return Promise.reject(new Error("Refresh notifications before making changes."));
      }

      if (mutation) {
        pendingWritesRef.current += 1;
        setSaving(true);
      }

      const operation = queueRef.current.then(async () => {
        let mutationSaved = false;

        try {
          if (!mountedRef.current) return;

          if (mutation) {
            if (!readyRef.current) {
              throw new Error("Refresh notifications before making changes.");
            }

            await mutation(userId);
            mutationSaved = true;
          }

          if (!mountedRef.current) return;

          const latest = await loadNotificationData(userId, reconcile);

          if (!mountedRef.current) return;

          setData(latest);
          readyRef.current = true;
          setStorageError(null);
        } catch (error) {
          readyRef.current = false;

          const message = mutationSaved
            ? "Changes were saved, but notifications could not be refreshed. Please retry loading."
            : errorMessage(error);

          if (mountedRef.current) setStorageError(message);

          throw new Error(message);
        } finally {
          if (mutation) {
            pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
            if (mountedRef.current) setSaving(pendingWritesRef.current > 0);
          }

          if (mountedRef.current) setLoading(false);
        }
      });

      // Failed requests must not block subsequent refreshes.
      queueRef.current = operation.catch(() => undefined);

      return operation;
    },
    [userId, authLoading],
  );

  const refreshNotifications = useCallback(
    () => enqueue(false),
    [enqueue],
  );

  const retryLoading = useCallback(async (): Promise<void> => {
    if (!userId || authLoading || !mountedRef.current) return;

    setLoading(true);
    // The context exposes loading errors through storageError.
    await enqueue(true).catch(() => undefined);
  }, [userId, authLoading, enqueue]);

  // Reconcile existing inventory once on account startup and load cloud state.
  useEffect(() => {
    if (authLoading) return;

    if (!userId) {
      readyRef.current = false;
      setData(createInitialNotificationData());
      setStorageError(null);
      setLoading(false);
      return;
    }

    void retryLoading();
  }, [userId, authLoading, retryLoading]);

  // Only stock-relevant changes trigger a network refresh. Renewing signed
  // photo URLs does not need to synchronize notifications.
  const inventorySignature = useMemo(
    () =>
      JSON.stringify(
        [...products]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map(({ id, name, category, stock, threshold }) => [
            id, name, category, stock, threshold,
          ]),
      ),
    [products],
  );

  useEffect(() => {
    if (!userId || authLoading || businessLoading || businessStorageError) {
      return;
    }

    void refreshNotifications().catch(() => undefined);
  }, [
    userId,
    authLoading,
    businessLoading,
    businessStorageError,
    inventorySignature,
    refreshNotifications,
  ]);

  // Reload alerts after returning to the app, including changes made on
  // another device while the app was in the background.
  useEffect(() => {
    if (!userId || authLoading) return;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refreshNotifications().catch(() => undefined);
      }
    });

    return () => subscription.remove();
  }, [userId, authLoading, refreshNotifications]);

  const markAsRead = useCallback(
    (notificationId: string): Promise<void> =>
      enqueue(false, (sellerId) =>
        markCloudNotificationsRead(sellerId, notificationId),
      ),
    [enqueue],
  );

  const markAllAsRead = useCallback(
    (): Promise<void> =>
      enqueue(false, (sellerId) => markCloudNotificationsRead(sellerId)),
    [enqueue],
  );

  const updatePreferences = useCallback(
    (preferences: Partial<NotificationPreferences>): Promise<void> =>
      enqueue(false, (sellerId) =>
        updateCloudNotificationPreferences(sellerId, preferences),
      ),
    [enqueue],
  );

  // Reuse authorized product image URLs from BusinessContext. Historical
  // alerts for archived products can display the existing initials fallback.
  const notifications = useMemo(() => {
    const images = new Map(
      products.map((product) => [product.id, product.imageUri] as const),
    );

    return data.notifications.map((notification) => ({
      ...notification,
      imageUri: images.get(notification.productId) ?? null,
    }));
  }, [data.notifications, products]);

  const activeNotifications = useMemo(
    () => filterNotifications(notifications, "all"),
    [notifications],
  );

  const unreadNotifications = useMemo(
    () => filterNotifications(notifications, "unread"),
    [notifications],
  );

  const summary = useMemo(
    () => getNotificationSummary(notifications),
    [notifications],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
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
      notifications,
      activeNotifications,
      unreadNotifications,
      data.preferences,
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

