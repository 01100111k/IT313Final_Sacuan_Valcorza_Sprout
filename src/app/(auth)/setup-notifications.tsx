import { useEffect, useRef, useState } from "react";

import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import { Bell, BellRing, Package, Sprout } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/Button";
import Card from "../../components/Card";
import OnboardingProgress from "../../components/OnboardingProgress";

import { useAuthContext } from "../../context/AuthContext";

import { completeSellerOnboarding } from "../../services/profileService";

import {
  hasProfileFormErrors,
  normalizeProfileName,
  validateProfileForm,
} from "../../utils/settingsValidation";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

export default function SetupNotificationsScreen() {
  const router = useRouter();

  const { refreshAccount, userId, status } = useAuthContext();

  const params = useLocalSearchParams<{
    name?: string;
    expectedUserId?: string;
  }>();

  const name =
    typeof params.name === "string" ? normalizeProfileName(params.name) : "";

  const expectedUserId =
    typeof params.expectedUserId === "string" ? params.expectedUserId : "";
  const sessionMatches = Boolean(expectedUserId) && userId === expectedUserId;
  const currentUserRef = useRef(userId);
  currentUserRef.current = userId;
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [saving, setSaving] = useState(false);

  const [completed, setCompleted] = useState(false);

  const [selectedPreference, setSelectedPreference] = useState<boolean | null>(
    null,
  );

  const busyRef = useRef(false);

  const disabled =
    saving || completed || !sessionMatches || status !== "onboarding";

  useEffect(() => {
    if (status === "checking") return;
    if (!sessionMatches || (!saving && !completed && status !== "onboarding")) {
      router.replace("/");
    }
  }, [status, sessionMatches, saving, completed, router]);

  // Complete seller onboarding.

  const completeOnboarding = async (notificationsEnabled: boolean) => {
    if (busyRef.current || completed) return;

    if (!sessionMatches || status !== "onboarding") {
      Alert.alert("Session unavailable", "Please sign in again.");

      router.replace("/");
      return;
    }

    const validationErrors = validateProfileForm({
      name,
      avatarUri: null,
    });

    if (hasProfileFormErrors(validationErrors)) {
      Alert.alert(
        "Invalid profile information",
        validationErrors.name || "Please enter your name again.",
      );

      router.replace("/setup-name");
      return;
    }

    busyRef.current = true;

    setSaving(true);
    setSelectedPreference(notificationsEnabled);

    try {
      const result = await completeSellerOnboarding(
        name,
        notificationsEnabled,
        expectedUserId,
      );

      if (!mountedRef.current || currentUserRef.current !== expectedUserId)
        return;

      if (result.userId !== expectedUserId) {
        throw new Error("The seller session has changed.");
      }

      setCompleted(true);

      await refreshAccount();

      if (mountedRef.current && currentUserRef.current === expectedUserId)
        router.replace("/");
    } catch (error) {
      if (!mountedRef.current || currentUserRef.current !== expectedUserId)
        return;
      Alert.alert(
        "Unable to complete setup",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setSaving(false);
        setSelectedPreference(null);
      }
    }
  };

  // Enable inventory notifications.

  const handleAllowNotifications = () => {
    void completeOnboarding(true);
  };

  // Continue without notifications.

  const handleSkip = () => {
    void completeOnboarding(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.screenContent}>
          <OnboardingProgress step={3} label="Notifications" />

          <View style={styles.illustration}>
            <View style={styles.iconContainer}>
              <BellRing size={46} color={Colors.primary} />
            </View>
          </View>

          <View style={styles.heading}>
            <Text style={styles.title}>A heads-up before you run out</Text>

            <Text style={styles.subtitle}>
              Get in-app alerts when your products are running low, so you're
              always ready for your next sale.
            </Text>
          </View>

          {/* Notification preview */}

          <View style={styles.previewSection}>
            <Text style={styles.previewLabel}>NOTIFICATION PREVIEW</Text>

            <Card style={styles.notificationCard}>
              <View style={styles.notificationHeader}>
                <View style={styles.appIcon}>
                  <Sprout size={20} color={Colors.primary} />
                </View>

                <Text style={styles.appName}>Sprout</Text>

                <Text style={styles.notificationTime}>now</Text>
              </View>

              <View style={styles.notificationContent}>
                <View style={styles.warningIcon}>
                  <Package size={24} color={Colors.brown} />
                </View>

                <View style={styles.notificationDetails}>
                  <Text style={styles.notificationTitle}>Low stock alert</Text>

                  <Text style={styles.notificationDescription}>
                    Chocolate Cookies only has 3 items left. Time to restock!
                  </Text>
                </View>
              </View>
            </Card>
          </View>

          {/* Completion message */}

          {completed ? (
            <Card>
              <Text style={styles.notificationTitle}>Setup complete!</Text>

              <Text style={styles.notificationDescription}>
                Your seller profile has been saved. Verifying your account...
              </Text>
            </Card>
          ) : null}

          {/* Onboarding actions */}

          <View style={styles.actions}>
            <Button
              title={completed ? "Setup complete" : "Allow notifications"}
              onPress={handleAllowNotifications}
              loading={saving && selectedPreference === true}
              disabled={disabled}
              icon={<Bell size={20} color={Colors.white} />}
            />

            <Pressable
              onPress={handleSkip}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{
                disabled,
              }}
              style={styles.skipButton}
            >
              <Text style={[styles.skipText, disabled && styles.disabledText]}>
                {saving && selectedPreference === false
                  ? "Saving..."
                  : "Not now"}
              </Text>
            </Pressable>

            <Text style={styles.footerText}>
              You can change this anytime in Settings.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical: Spacing.xl,
  },

  screenContent: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: Spacing.xl,
  },

  illustration: {
    alignItems: "center",
    paddingVertical: Spacing.lg,
  },

  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    gap: Spacing.sm,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: 22,
  },

  previewSection: {
    gap: Spacing.sm,
  },

  previewLabel: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },

  notificationCard: {
    backgroundColor: Colors.white,
    borderColor: Colors.border,
    gap: Spacing.md,
  },

  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },

  appIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  appName: {
    flex: 1,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  notificationTime: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
  },

  notificationContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },

  warningIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.warningLight,
    alignItems: "center",
    justifyContent: "center",
  },

  notificationDetails: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  notificationTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  notificationDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  actions: {
    gap: Spacing.sm,
  },

  skipButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  skipText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  disabledText: {
    color: Colors.textMuted,
  },

  footerText: {
    fontSize: Typography.size.sm,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
});
