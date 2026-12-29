import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BusinessProvider } from "../context/BusinessContext";
import { NotificationProvider } from "../context/NotificationContext";
import { SettingsProvider } from "../context/SettingsContext";

import { Colors } from "../constants/colors";

import { initializeAuthLifecycle, supabase } from "../lib/supabase";

export default function RootLayout() {
  useEffect(() => {
    const cleanupAuthLifecycle = initializeAuthLifecycle();

    return cleanupAuthLifecycle;
  }, []);

  useEffect(() => {
    if (!__DEV__) {
      return;
    }

    const controller = new AbortController();

    async function testSupabaseConnection() {
      try {
        console.log("[Sprout] Testing Supabase connection...");

        const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();

        const supabasePublishableKey =
          process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

        if (!supabaseUrl || !supabasePublishableKey) {
          throw new Error("Missing Supabase environment variables.");
        }

        const response = await fetch(
          `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/health`,
          {
            method: "GET",
            headers: {
              apikey: supabasePublishableKey,
            },
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(`HTTP Status: ${response.status}`);
        }

        if (controller.signal.aborted) {
          return;
        }

        console.log("[Sprout] Successfully connected to Supabase!");

        console.log("[Sprout] HTTP Status:", response.status);

        const { error } = await supabase.auth.getSession();

        if (controller.signal.aborted) {
          return;
        }

        if (error) {
          console.warn("[Sprout] Session check failed:", error.message);
        } else {
          console.log("[Sprout] Supabase client initialized successfully!");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.warn(
            "[Sprout] Supabase connection failed:",
            error instanceof Error ? error.message : "Unknown error",
          );
        }
      }
    }

    void testSupabaseConnection();

    return () => {
      controller.abort();
    };
  }, []);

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
