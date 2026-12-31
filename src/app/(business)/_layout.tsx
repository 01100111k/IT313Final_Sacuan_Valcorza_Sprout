import { Stack } from "expo-router";

import PhoneAlerts from "@/components/PhoneAlerts";
import { useAuthContext } from "@/context/AuthContext";
import { BusinessProvider } from "@/context/BusinessContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { SettingsProvider } from "@/context/SettingsContext";

import { Colors } from "@/constants/colors";

export default function BusinessLayout() {
  const { userId, canAccessBusiness } = useAuthContext();

  if (!userId || !canAccessBusiness) {
    return null;
  }

  return (
    <SettingsProvider key={userId}>
      <BusinessProvider>
        <NotificationProvider>
          <PhoneAlerts />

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
