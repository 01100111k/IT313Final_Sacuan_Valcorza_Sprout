import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "../components/Button";
import Logo from "../components/Logo";
import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";
import { useAuthContext } from "../context/AuthContext";

export default function SplashScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const opacity = useRef(new Animated.Value(0)).current;
  const { status, error, refreshAccount, signOut } = useAuthContext();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (!active) return;
        if (reduce) opacity.setValue(1);
        else
          Animated.timing(opacity, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }).start();
      })
      .catch(() => {
        if (active) opacity.setValue(1);
      });
    return () => {
      active = false;
      opacity.stopAnimation();
    };
  }, [opacity]);
  useEffect(() => {
    if (busy) return;

    if (status === "signed-out") {
      router.replace("/login");
      return;
    }

    if (status === "onboarding") {
      router.replace("/setup-name");
      return;
    }

    if (status === "ready") {
      router.replace("/(business)/(tabs)/home");
    }
  }, [status, router, busy]);
  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    setLocalError("");
    try {
      await signOut();
    } catch {
      setLocalError("Unable to sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const handleRetry = async () => {
    setLocalError("");
    await refreshAccount();
  };
  const loading = status === "checking" || busy;
  const message =
    localError ||
    (status === "error" ? error || "Unable to verify your account." : "");
  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={[styles.content, { opacity }]}>
        <Logo
          size={width < 360 ? "medium" : "large"}
          showTagline
          tagline="Grow your small business."
        />
        <Text style={styles.description}>Your campus business companion.</Text>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={styles.statusText}>Checking your account...</Text>
          </View>
        )}
        {!loading && message ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to continue</Text>
            <Text style={styles.errorMessage}>{message}</Text>
            <Button title="Try again" variant="outline" onPress={handleRetry} />
            <Button title="Sign out" variant="text" onPress={handleSignOut} />
          </View>
        ) : null}
        {!loading && !message && status === "unverified" && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Email verification required</Text>
            <Text style={styles.errorMessage}>
              Please verify your email before continuing.
            </Text>
            <Button
              title="Sign out"
              variant="outline"
              onPress={handleSignOut}
            />
          </View>
        )}
        {!loading && !message && status === "ready" && (
          <View style={styles.successCard}>
            <Text style={styles.successTitle}>Welcome back!</Text>
            <Text style={styles.statusText}>
              Your account is verified and your seller profile is ready.
            </Text>
            <Text style={styles.statusText}>
              Dashboard access will be available after secure data integration.
            </Text>
            <Button
              title="Sign out"
              variant="outline"
              onPress={handleSignOut}
            />
          </View>
        )}
      </Animated.View>
      <View style={styles.footer}>
        <Text style={styles.version}>Version 1.0.0</Text>
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.screenPadding,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  description: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  footer: { alignItems: "center", paddingBottom: Spacing.xl },
  version: {
    fontSize: Typography.size.sm,
    color: Colors.brown,
    textAlign: "center",
  },
  loadingContainer: {
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
  statusText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  errorCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  errorTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.error,
    textAlign: "center",
  },
  errorMessage: {
    fontSize: Typography.size.sm,
    color: Colors.error,
    textAlign: "center",
    lineHeight: 20,
  },
  successCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  successTitle: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },
});
