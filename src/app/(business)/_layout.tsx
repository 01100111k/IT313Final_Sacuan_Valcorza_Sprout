import { useEffect } from "react";

import { Stack } from "expo-router";

import { useAuthContext } from "@/context/AuthContext";
import { BusinessProvider } from "@/context/BusinessContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { SettingsProvider } from "@/context/SettingsContext";

import { useCashierFilterStore } from "@/store/useCashierFilterStore";
import { useProductFilterStore } from "@/store/useProductFilterStore";

import { Colors } from "@/constants/colors";

export default function BusinessLayout() {
  const { userId, canAccessBusiness } = useAuthContext();

  const clearCashierFilters = useCashierFilterStore((state) => state.clear);
  const clearProductFilters = useProductFilterStore((state) => state.clear);

  // The next seller must not start with the previous seller's filters.

  useEffect(() => {
    return () => {
      clearCashierFilters();
      clearProductFilters();
    };
  }, [userId, clearCashierFilters, clearProductFilters]);

  if (!userId || !canAccessBusiness) {
    return null;
  }

  return (
    <SettingsProvider key={userId}>
      <BusinessProvider>
        <NotificationProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor: Colors.background,
              },
            }}
          >
            <Stack.Screen name="(tabs)" />

            <Stack.Screen
              name="notifications"
              options={{
                animation: "slide_from_right",
              }}
            />
          </Stack>
        </NotificationProvider>
      </BusinessProvider>
    </SettingsProvider>
  );
}
