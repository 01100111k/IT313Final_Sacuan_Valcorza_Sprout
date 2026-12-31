import * as SproutSplashScreen from "expo-splash-screen";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { useEffect, useState } from "react";

import { Platform, StyleSheet, View } from "react-native";

import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuthContext } from "../context/AuthContext";

import Logo from "../components/Logo";

import { Colors } from "../constants/colors";

import { initializeAuthLifecycle } from "../lib/supabase";

const BUSINESS_ACCESS_ENABLED = true;

// Application navigation.

function AppNavigator() {
  const { canAccessBusiness, userId } = useAuthContext();

  const businessAccess =
    BUSINESS_ACCESS_ENABLED && canAccessBusiness && Boolean(userId);

  return (
    <>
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

        <Stack.Protected guard={businessAccess}>
          <Stack.Screen name="(business)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

// Prevent the native splash screen from disappearing
// before the branded Sprout launch screen is ready.

if (Platform.OS !== "web") {
  void SproutSplashScreen.preventAutoHideAsync().catch(() => undefined);
}

export default function RootLayout() {
  const [showLaunch, setShowLaunch] = useState(Platform.OS !== "web");

  const [launchLaidOut, setLaunchLaidOut] = useState(false);

  // Display the branded launch screen briefly while
  // authentication and navigation initialize.

  useEffect(() => {
    if (Platform.OS === "web" || !showLaunch || !launchLaidOut) {
      return;
    }

    void SproutSplashScreen.hideAsync().catch(() => undefined);

    const timer = setTimeout(() => {
      setShowLaunch(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [showLaunch, launchLaidOut]);

  // Prevent the application from becoming stuck
  // on the splash screen if initialization is delayed.

  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }

    const fallback = setTimeout(() => {
      void SproutSplashScreen.hideAsync().catch(() => undefined);

      setShowLaunch(false);
    }, 5000);

    return () => clearTimeout(fallback);
  }, []);

  // Initialize the Supabase authentication lifecycle.

  useEffect(() => {
    const cleanup = initializeAuthLifecycle();

    return cleanup;
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <View style={styles.root}>
          <AppNavigator />

          {showLaunch && (
            <View
              style={styles.launchScreen}
              onLayout={() => setLaunchLaidOut(true)}
              accessibilityViewIsModal
            >
              <Logo
                size="large"
                showTagline
                tagline="Grow your small business."
              />
            </View>
          )}
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

// Application styles.

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  launchScreen: {
    position: "absolute",

    top: 0,
    right: 0,
    bottom: 0,
    left: 0,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: Colors.background,

    zIndex: 100,
    elevation: 32,
  },
});
