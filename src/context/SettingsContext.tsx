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
    loadSettings,
    saveSettings,
} from "../services/settingsService";

// Settings context structure.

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

// Provider props.

type SettingsProviderProps = {
  children: ReactNode;
};

// Settings updater.

type SettingsUpdater = (current: AppSettings) => AppSettings;

// Create context.

const SettingsContext = createContext<SettingsContextValue | null>(null);

// Settings provider.

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<AppSettings>(createDefaultSettings);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [storageError, setStorageError] = useState<string | null>(null);

  // Keep the latest settings available
  // for asynchronous operations.

  const settingsRef = useRef(settings);

  const readyRef = useRef(false);

  const mountedRef = useRef(false);

  const pendingWritesRef = useRef(0);

  // Queue storage operations to prevent
  // simultaneous writes.

  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const loadPromiseRef = useRef<Promise<void> | null>(null);

  // Load saved settings.

  const initializeSettings = useCallback(async (): Promise<void> => {
    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    const operation = (async () => {
      if (mountedRef.current) {
        setLoading(true);
        setStorageError(null);
      }

      try {
        // Wait for existing writes.

        await queueRef.current;

        readyRef.current = false;

        const loadedSettings = await loadSettings();

        if (!mountedRef.current) {
          return;
        }

        settingsRef.current = loadedSettings;

        setSettings(loadedSettings);

        readyRef.current = true;
      } catch (error) {
        readyRef.current = false;

        if (mountedRef.current) {
          setStorageError(
            error instanceof Error ? error.message : "Unable to load settings.",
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
  }, []);

  // Initialize settings when the provider
  // is mounted.

  useEffect(() => {
    mountedRef.current = true;

    void initializeSettings();

    return () => {
      mountedRef.current = false;

      readyRef.current = false;
    };
  }, [initializeSettings]);

  // Queue and persist settings changes.

  const enqueueUpdate = useCallback(
    (updater: SettingsUpdater): Promise<void> => {
      if (!readyRef.current || loadPromiseRef.current) {
        return Promise.reject(
          new Error("Settings are not ready. Please try again."),
        );
      }

      pendingWritesRef.current += 1;

      if (mountedRef.current) {
        setSaving(true);
      }

      const operation = queueRef.current
        .then(async () => {
          if (!readyRef.current) {
            throw new Error("Settings are unavailable.");
          }

          const current = settingsRef.current;

          const next = updater(current);

          // Avoid unnecessary storage writes.

          if (JSON.stringify(current) === JSON.stringify(next)) {
            return;
          }

          const savedSettings = await saveSettings(next);

          settingsRef.current = savedSettings;

          if (mountedRef.current) {
            setSettings(savedSettings);

            setStorageError(null);
          }
        })
        .catch((error: unknown) => {
          if (mountedRef.current) {
            setStorageError(
              error instanceof Error
                ? error.message
                : "Unable to save settings.",
            );
          }

          throw error;
        })
        .finally(() => {
          pendingWritesRef.current -= 1;

          if (mountedRef.current) {
            setSaving(pendingWritesRef.current > 0);
          }
        });

      // Allow future writes even if
      // an earlier operation fails.

      queueRef.current = operation.catch(() => undefined);

      return operation;
    },
    [],
  );

  // Update seller profile.

  const updateProfile = useCallback(
    (updates: ProfileUpdate): Promise<void> => {
      return enqueueUpdate((current) => ({
        ...current,

        profile: {
          ...current.profile,
          ...updates,
        },
      }));
    },
    [enqueueUpdate],
  );

  // Update shop information.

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

  // Update receipt customization.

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
          (!Number.isSafeInteger(threshold) || threshold < 0)
        ) {
          throw new Error(
            "The low-stock threshold must be a non-negative whole number.",
          );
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

  // Restore shop, receipt and business
  // preferences while preserving the profile.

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

  // Retry loading saved settings.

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

      loading,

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
