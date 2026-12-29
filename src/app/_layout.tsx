import { Stack } from "expo-router";

import { StatusBar } from "expo-status-bar";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { BusinessProvider } from "../context/BusinessContext";

import { NotificationProvider } from "../context/NotificationContext";

import { SettingsProvider } from "../context/SettingsContext";

import { Colors } from "../constants/colors";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <BusinessProvider>
          <NotificationProvider>
            <StatusBar style="dark" />

            <Stack
              screenOptions={{
                headerShown: false,

                contentStyle: {
                  backgroundColor: Colors.background,
                },
              }}
            >
              <Stack.Screen name="index" />

              <Stack.Screen name="(auth)" />

              <Stack.Screen name="(tabs)" />

              <Stack.Screen
                name="notifications"
                options={{
                  headerShown: false,
                  animation: "slide_from_right",
                }}
              />
            </Stack>
          </NotificationProvider>
        </BusinessProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
