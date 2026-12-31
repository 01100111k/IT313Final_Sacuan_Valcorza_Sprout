import type { ErrorBoundaryProps } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import ErrorView from "@/components/ErrorView";

import { Colors } from "@/constants/colors";

// Shown in place of a screen that crashed. The tabs stay usable.

export default function ScreenErrorBoundary({
  error,
  retry,
}: ErrorBoundaryProps) {
  useEffect(() => {
    console.error("Screen crashed:", error);
  }, [error]);

  return (
    <View style={styles.container}>
      <ErrorView
        title="Something went wrong"
        message="This screen had a problem. Your saved records are safe. Please try again."
        onRetry={() => {
          void retry();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
