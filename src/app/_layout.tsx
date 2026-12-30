import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuthContext } from "../context/AuthContext";

import { Colors } from "../constants/colors";
import { initializeAuthLifecycle } from "../lib/supabase";

const BUSINESS_ACCESS_ENABLED = true;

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

export default function RootLayout() {
  useEffect(() => {
    const cleanup = initializeAuthLifecycle();

    return cleanup;
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
