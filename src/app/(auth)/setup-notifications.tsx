import { useRef, useState } from "react";

import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";

import { Bell, BellRing, Package, Sprout } from "lucide-react-native";

import Button from "../../components/Button";
import Card from "../../components/Card";
import OnboardingProgress from "../../components/OnboardingProgress";

import { useNotifications } from "../../hooks/useNotifications";
import { useSettings } from "../../hooks/useSettings";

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

  const params = useLocalSearchParams<{
    email?: string;
    name?: string;
  }>();

  const name =
    typeof params.name === "string" ? normalizeProfileName(params.name) : "";

  const email = typeof params.email === "string" ? params.email.trim() : "";

  // Shared profile settings.

  const {
    profile,
    updateProfile,
    loading: settingsLoading,
    saving: settingsSaving,
    storageError: settingsError,
    retryLoading: retrySettings,
  } = useSettings();

  // Shared notification preferences.

  const {
    updatePreferences,
    loading: notificationsLoading,
    saving: notificationsSaving,
    storageError: notificationsError,
    retryLoading: retryNotifications,
  } = useNotifications();

  // Local submission state.

  const [saving, setSaving] = useState(false);

  const [selectedPreference, setSelectedPreference] = useState<boolean | null>(
    null,
  );

  const busyRef = useRef(false);

  const loading = settingsLoading || notificationsLoading;

  const storageError = settingsError || notificationsError;

  const disabled =
    saving ||
    loading ||
    settingsSaving ||
    notificationsSaving ||
    Boolean(storageError);

  // Complete registration onboarding.

  const completeOnboarding = async (notificationsEnabled: boolean) => {
    if (busyRef.current || disabled) {
      return;
    }

    if (!name || !email) {
      Alert.alert(
        "Missing profile information",
        "Please complete your registration again.",
      );

      router.dismissTo("/signup");

      return;
    }

    // Preserve the existing photo only
    // when the email belongs to the same
    // locally saved demo profile.

    const sameProfile =
      profile.email.trim().toLowerCase() === email.toLowerCase();

    const avatarUri = sameProfile ? profile.avatarUri : null;

    const validationErrors = validateProfileForm({
      name,
      avatarUri,
    });

    if (hasProfileFormErrors(validationErrors)) {
      Alert.alert(
        "Invalid profile information",
        validationErrors.name ||
          validationErrors.avatarUri ||
          "Please complete your registration again.",
      );

      return;
    }

    busyRef.current = true;

    setSaving(true);

    setSelectedPreference(notificationsEnabled);

    try {
      // Save the profile through the
      // shared SettingsContext.

      await updateProfile({
        name,
        email,
        avatarUri,
      });

      // Save the notification preference
      // through NotificationContext.

      await updatePreferences({
        enabled: notificationsEnabled,
      });

      // Device push notifications and
      // real authentication will be
      // implemented in a later phase.

      router.dismissAll();

      router.replace("/home");
    } catch (error) {
      Alert.alert(
        "Something went wrong",
        error instanceof Error
          ? error.message
          : "Unable to save your preferences. Please try again.",
      );
    } finally {
      busyRef.current = false;

      setSaving(false);

      setSelectedPreference(null);
    }
  };

  // Enable in-app stock notifications.

  const handleAllowNotifications = () => {
    void completeOnboarding(true);
  };

  // Disable in-app stock notifications.

  const handleSkip = () => {
    void completeOnboarding(false);
  };

  // Retry loading shared settings.

  const handleRetry = async () => {
    try {
      if (settingsError) {
        await retrySettings();
      }

      if (notificationsError) {
        await retryNotifications();
      }
    } catch {
      Alert.alert("Unable to load preferences", "Please try again.");
    }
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
              Get notified when your products are running low, so you're always
              ready for your next sale.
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

          {/* Loading error */}

          {storageError ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Unable to load preferences</Text>

              <Text style={styles.errorMessage}>{storageError}</Text>

              <Button
                title="Try again"
                variant="outline"
                disabled={saving || loading}
                onPress={() => {
                  void handleRetry();
                }}
              />
            </View>
          ) : null}

          {/* Onboarding actions */}

          <View style={styles.actions}>
            <Button
              title={loading ? "Loading preferences..." : "Allow notifications"}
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

  errorCard: {
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  errorTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,
    color: Colors.error,
    lineHeight: Typography.lineHeight.tight,
  },
});
