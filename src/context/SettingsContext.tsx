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

import type {
  AppSettings,
  BusinessSettingsUpdate,
  ProfileUpdate,
  ReceiptSettingsUpdate,
  ShopDetailsUpdate,
} from "../types/settings";

import {
  createDefaultSettings,
  loadSellerSettings,
  saveSellerSettings,
} from "../services/settingsService";

import { useAuth } from "../hooks/useAuth";

type SettingsContextValue = {
  settings: AppSettings;
  profile: AppSettings["profile"];
  shop: AppSettings["shop"];
  receipt: AppSettings["receipt"];
  business: AppSettings["business"];

  loading: boolean;
  saving: boolean;
  storageError: string | null;

  updateProfile: (updates: ProfileUpdate) => Promise<void>;

  updateShopDetails: (updates: ShopDetailsUpdate) => Promise<void>;

  updateReceiptSettings: (updates: ReceiptSettingsUpdate) => Promise<void>;

  updateBusinessSettings: (updates: BusinessSettingsUpdate) => Promise<void>;

  resetBusinessSettings: () => Promise<void>;

  retryLoading: () => Promise<void>;
};

type SettingsProviderProps = {
  children: ReactNode;
};

type SettingsUpdater = (current: AppSettings) => AppSettings;

const SettingsContext = createContext<SettingsContextValue | null>(null);

// Remount settings whenever the seller account changes.

export function SettingsProvider({ children }: SettingsProviderProps) {
  const { userId, loading } = useAuth();

  return (
    <AccountSettingsProvider
      key={userId ?? "signed-out"}
      userId={userId}
      authLoading={loading}
    >
      {children}
    </AccountSettingsProvider>
  );
}

function AccountSettingsProvider({
  children,
  userId,
  authLoading,
}: {
  children: ReactNode;
  userId: string | null;
  authLoading: boolean;
}) {
  const [settings, setSettings] = useState<AppSettings>(createDefaultSettings);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [storageError, setStorageError] = useState<string | null>(null);

  const settingsRef = useRef(settings);

  const readyRef = useRef(false);

  const mountedRef = useRef(false);

  const pendingWritesRef = useRef(0);

  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const loadPromiseRef = useRef<Promise<void> | null>(null);

  // Load authenticated seller settings.

  const initializeSettings = useCallback(async (): Promise<void> => {
    if (authLoading) return;

    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    if (!userId) {
      readyRef.current = false;

      const defaults = createDefaultSettings();

      settingsRef.current = defaults;

      setSettings(defaults);
      setStorageError(null);
      setLoading(false);

      return;
    }

    const operation = (async () => {
      readyRef.current = false;

      if (mountedRef.current) {
        setLoading(true);
        setStorageError(null);
      }

      try {
        await queueRef.current;

        const loadedSettings = await loadSellerSettings(userId);

        if (!mountedRef.current) return;

        settingsRef.current = loadedSettings;

        setSettings(loadedSettings);

        readyRef.current = true;
      } catch (error) {
        readyRef.current = false;

        if (mountedRef.current) {
          setStorageError(
            error instanceof Error
              ? error.message
              : "Unable to load seller settings.",
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    })();

    loadPromiseRef.current = operation;

    try {
      await operation;
    } finally {
      loadPromiseRef.current = null;
    }
  }, [userId, authLoading]);

  // Initialize and clean up account settings.

  useEffect(() => {
    mountedRef.current = true;

    void initializeSettings();

    return () => {
      mountedRef.current = false;

      readyRef.current = false;
    };
  }, [initializeSettings]);

  // Serialize settings updates.

  const enqueueUpdate = useCallback(
    (updater: SettingsUpdater): Promise<void> => {
      if (
        !userId ||
        !mountedRef.current ||
        !readyRef.current ||
        loadPromiseRef.current
      ) {
        return Promise.reject(
          new Error("Seller settings are not ready. Please try again."),
        );
      }

      pendingWritesRef.current += 1;

      if (mountedRef.current) {
        setSaving(true);
      }

      const operation = queueRef.current
        .then(async () => {
          if (!mountedRef.current || !readyRef.current) {
            throw new Error("Seller settings are unavailable.");
          }

          const current = settingsRef.current;

          const next = updater(current);

          if (JSON.stringify(current) === JSON.stringify(next)) {
            return;
          }

          const savedSettings = await saveSellerSettings(userId, current, next);

          if (!mountedRef.current) return;

          settingsRef.current = savedSettings;

          setSettings(savedSettings);

          setStorageError(null);
        })
        .catch((error: unknown) => {
          // Require a fresh cloud load after a failed save.

          readyRef.current = false;

          if (mountedRef.current) {
            setStorageError(
              error instanceof Error
                ? error.message
                : "Unable to save seller settings.",
            );
          }

          throw error;
        })
        .finally(() => {
          pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);

          if (mountedRef.current) {
            setSaving(pendingWritesRef.current > 0);
          }
        });

      queueRef.current = operation.catch(() => undefined);

      return operation;
    },
    [userId],
  );

  // Update seller profile.

  const updateProfile = useCallback(
    (updates: ProfileUpdate): Promise<void> => {
      return enqueueUpdate((current) => ({
        ...current,

        profile: {
          ...current.profile,
          ...updates,

          // Account email remains read-only.

          email: current.profile.email,
        },
      }));
    },
    [enqueueUpdate],
  );

  // Update shop details.

  const updateShopDetails = useCallback(
    (updates: ShopDetailsUpdate): Promise<void> => {
      return enqueueUpdate((current) => ({
        ...current,

        shop: {
          ...current.shop,
          ...updates,
        },
      }));
    },
    [enqueueUpdate],
  );

  // Update receipt preferences.

  const updateReceiptSettings = useCallback(
    (updates: ReceiptSettingsUpdate): Promise<void> => {
      return enqueueUpdate((current) => ({
        ...current,

        receipt: {
          ...current.receipt,
          ...updates,
        },
      }));
    },
    [enqueueUpdate],
  );

  // Update business preferences.

  const updateBusinessSettings = useCallback(
    (updates: BusinessSettingsUpdate): Promise<void> => {
      return enqueueUpdate((current) => {
        const threshold = updates.defaultLowStockThreshold;

        if (
          threshold !== undefined &&
          (!Number.isInteger(threshold) ||
            threshold < 0 ||
            threshold > 2147483647)
        ) {
          throw new Error("Please enter a valid low-stock threshold.");
        }

        return {
          ...current,

          business: {
            ...current.business,
            ...updates,

            currency: "PHP",

            paymentMethod: "cash",
          },
        };
      });
    },
    [enqueueUpdate],
  );

  // Restore default business settings
  // while preserving the seller profile.

  const resetBusinessSettings = useCallback((): Promise<void> => {
    return enqueueUpdate((current) => {
      const defaults = createDefaultSettings();

      return {
        ...defaults,

        profile: {
          ...current.profile,
        },
      };
    });
  }, [enqueueUpdate]);

  // Retry loading settings from Supabase.

  const retryLoading = useCallback(async (): Promise<void> => {
    await initializeSettings();
  }, [initializeSettings]);

  // Shared context value.

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,

      profile: settings.profile,

      shop: settings.shop,

      receipt: settings.receipt,

      business: settings.business,

      loading: loading || authLoading,

      saving,

      storageError,

      updateProfile,

      updateShopDetails,

      updateReceiptSettings,

      updateBusinessSettings,

      resetBusinessSettings,

      retryLoading,
    }),
    [
      settings,
      loading,
      authLoading,
      saving,
      storageError,
      updateProfile,
      updateShopDetails,
      updateReceiptSettings,
      updateBusinessSettings,
      resetBusinessSettings,
      retryLoading,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

// Access the settings context.

export function useSettingsContext() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error(
      "useSettingsContext must be used within a SettingsProvider.",
    );
  }

  return context;
}
