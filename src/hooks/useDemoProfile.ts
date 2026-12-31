import { useMemo } from "react";

import { useNotifications } from "@/hooks/useNotifications";
import { useSettings } from "@/hooks/useSettings";

export type DemoProfile = {
  name: string;
  email: string;
  avatarUri: string | null;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
};

export function useDemoProfile() {
  const {
    profile: sellerProfile,
    loading: settingsLoading,
    storageError: settingsError,
  } = useSettings();

  const { preferences, loading: notificationsLoading } = useNotifications();

  const loading = settingsLoading || notificationsLoading;

  const profile = useMemo<DemoProfile | null>(() => {
    if (settingsLoading || settingsError) {
      return null;
    }

    return {
      name: sellerProfile.name,
      email: sellerProfile.email,
      avatarUri: sellerProfile.avatarUri,
      notificationsEnabled: preferences.enabled,
      onboardingCompleted: Boolean(sellerProfile.email.trim()),
    };
  }, [sellerProfile, preferences.enabled, settingsLoading, settingsError]);

  return {
    profile,
    loading,
  };
}
