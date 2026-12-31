import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { useAuthContext } from "@/context/AuthContext";

import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  Banknote,
  Bell,
  CircleHelp,
  Download,
  Info,
  LogOut,
  Package,
  Pencil,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sprout,
  Store,
  Wallet,
} from "lucide-react-native";

import Button from "@/components/Button";

import ProfileAvatar from "@/components/ProfileAvatar";

import SettingsRow from "@/components/SettingsRow";

import SettingsSection from "@/components/SettingsSection";

import SettingsToggle from "@/components/SettingsToggle";

import EditProfileModal from "@/components/EditProfileModal";
import EditShopDetailsModal from "@/components/EditShopDetailsModal";
import LowStockThresholdModal from "@/components/LowStockThresholdModal";
import ReceiptSettingsModal from "@/components/ReceiptSettingsModal";
import SettingsInfoModal, {
  type SettingsInfoType,
} from "@/components/SettingsInfoModal";
import type { NotificationPreferences } from "@/types/notification";

import { useSettings } from "@/hooks/useSettings";

import { useNotifications } from "@/hooks/useNotifications";

import { usePhoneAlertSetting } from "@/hooks/usePhoneAlertSetting";

import type {
  BusinessSettingsUpdate,
  ProfileUpdate,
  ReceiptSettingsUpdate,
  ShopDetailsUpdate,
} from "@/types/settings";

import { Colors } from "@/constants/colors";

import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

// Settings screen.

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut } = useAuthContext();
  const signOutBusy = useRef(false);
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Profile modal state.

  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [shopDetailsVisible, setShopDetailsVisible] = useState(false);
  const [receiptSettingsVisible, setReceiptSettingsVisible] = useState(false);
  const [thresholdVisible, setThresholdVisible] = useState(false);

  const [infoType, setInfoType] = useState<SettingsInfoType | null>(null);

  // Track unavailable profile images.

  const [failedAvatarUri, setFailedAvatarUri] = useState<string | null>(null);

  // Application settings.

  const {
    profile,
    shop,
    receipt,
    sellerName,
    shopName,
    thresholdLabel,
    defaultLowStockThreshold,
    updateBusinessSettings,
    appVersion,
    appTagline,
    loading,
    saving,
    storageError,
    retryLoading,
    updateProfile,
    updateShopDetails,
    updateReceiptSettings,
  } = useSettings();

  // Existing notification preferences.

  const {
    preferences,
    loading: notificationsLoading,
    saving: notificationsSaving,
    storageError: notificationError,
    updatePreferences,
    retryLoading: retryNotifications,
  } = useNotifications();

  // Alerts shown by the phone, outside the app.

  const phoneAlerts = usePhoneAlertSetting();

  const settingsDisabled = loading || saving || Boolean(storageError);

  const notificationsDisabled =
    notificationsLoading || notificationsSaving || Boolean(notificationError);

  const showProfileImage =
    Boolean(profile.avatarUri) && profile.avatarUri !== failedAvatarUri;

  // Open Edit Profile modal.

  const handleEditProfile = () => {
    if (settingsDisabled) {
      return;
    }

    setEditProfileVisible(true);
  };

  // Close Edit Profile modal.

  const handleCloseEditProfile = () => {
    setEditProfileVisible(false);
  };

  // Save seller profile changes.

  const handleSaveProfile = async (updates: ProfileUpdate): Promise<void> => {
    await updateProfile(updates);

    setFailedAvatarUri(null);
  };

  // Shop details.

  const handleShopDetails = () => {
    if (!settingsDisabled) setShopDetailsVisible(true);
  };

  const handleCloseShopDetails = () => {
    setShopDetailsVisible(false);
  };

  const handleSaveShopDetails = async (
    updates: ShopDetailsUpdate,
  ): Promise<void> => {
    await updateShopDetails(updates);
  };

  // Receipt preferences.

  const handleReceiptSettings = () => {
    if (!settingsDisabled) setReceiptSettingsVisible(true);
  };

  const handleCloseReceiptSettings = () => {
    setReceiptSettingsVisible(false);
  };

  const handleSaveReceiptSettings = async (
    updates: ReceiptSettingsUpdate,
  ): Promise<void> => {
    await updateReceiptSettings(updates);
  };

  // Stock notification preferences.

  const handleNotificationToggle = async (
    field: keyof NotificationPreferences,
    value: boolean,
  ) => {
    if (notificationsDisabled || (field !== "enabled" && !preferences.enabled))
      return;
    try {
      await updatePreferences({ [field]: value });
    } catch (error) {
      Alert.alert(
        "Unable to save",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  // Default inventory threshold.

  const handleLowStockThreshold = () => {
    if (!settingsDisabled) setThresholdVisible(true);
  };

  const handleCloseThreshold = () => setThresholdVisible(false);

  const handleSaveThreshold = async (
    updates: BusinessSettingsUpdate,
  ): Promise<void> => {
    await updateBusinessSettings(updates);
  };

  // Business data export.

  const handleExportData = () => {
    router.navigate("/reports");
  };

  // Account and support information.

  const handlePrivacy = () => setInfoType("privacy");
  const handleHelp = () => setInfoType("help");
  const handleAbout = () => setInfoType("about");
  const handleCloseInfo = () => setInfoType(null);

  // End the authenticated session without deleting business records.

  const performSignOut = async () => {
    if (signOutBusy.current) return;
    signOutBusy.current = true;

    try {
      await signOut();
      // The protected root navigator removes business routes.
      // The index screen handles signed-out redirection.
    } catch (error) {
      Alert.alert(
        "Unable to sign out",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      signOutBusy.current = false;
    }
  };

  const handleSignOut = () => {
    if (signOutBusy.current) return;

    if (saving || notificationsSaving) {
      Alert.alert("Please wait", "Your settings are still being saved.");
      return;
    }

    Alert.alert(
      "Sign out?",
      "Are you sure you want to sign out? Your saved business records will not be deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: () => {
            void performSignOut();
          },
        },
      ],
      { cancelable: true },
    );
  };

  // Initial loading state.

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />

          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: compact ? Spacing.md : Spacing.screenPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Screen heading */}

          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.screenTitle}>
              Settings
            </Text>

            <Text style={styles.screenSubtitle}>
              Manage your account and business.
            </Text>
          </View>

          {/* Settings storage error */}

          {storageError ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Unable to access settings</Text>

              <Text style={styles.errorMessage}>{storageError}</Text>

              <Button
                title="Try again"
                variant="outline"
                disabled={saving}
                onPress={() => {
                  void retryLoading();
                }}
              />
            </View>
          ) : null}

          {/* Seller profile card */}

          <View style={styles.profileCard}>
            <View style={styles.profileRow}>
              {showProfileImage && profile.avatarUri ? (
                <Image
                  source={{
                    uri: profile.avatarUri,
                  }}
                  style={styles.profileImage}
                  accessibilityLabel="Profile photo"
                  onError={() => {
                    setFailedAvatarUri(profile.avatarUri);
                  }}
                />
              ) : (
                <ProfileAvatar name={sellerName} size={56} />
              )}

              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{sellerName}</Text>

                {profile.email ? (
                  <Text style={styles.profileEmail}>{profile.email}</Text>
                ) : null}

                <Text style={styles.profileRole}>Campus seller</Text>
              </View>
            </View>

            <Button
              title="Edit profile"
              variant="secondary"
              icon={<Pencil size={16} color={Colors.primary} />}
              onPress={handleEditProfile}
              disabled={settingsDisabled}
              style={styles.editProfileButton}
            />
          </View>

          {/* Business settings */}

          <SettingsSection title="Business">
            <SettingsRow
              title="Shop details"
              description={shopName}
              icon={<Store size={20} color={Colors.primary} />}
              onPress={handleShopDetails}
              disabled={settingsDisabled}
              showDivider
            />

            <SettingsRow
              title="Receipt settings"
              description="Customize your receipts"
              icon={<Receipt size={20} color={Colors.primary} />}
              onPress={handleReceiptSettings}
              disabled={settingsDisabled}
              showDivider
            />

            <SettingsRow
              title="Currency"
              description="Philippine Peso"
              icon={<Wallet size={20} color={Colors.primary} />}
              value="PHP"
              showChevron={false}
              showDivider
            />

            <SettingsRow
              title="Payment method"
              icon={<Banknote size={20} color={Colors.primary} />}
              value="Cash"
              showChevron={false}
            />
          </SettingsSection>

          {/* Notification settings */}

          <SettingsSection
            title="Notifications"
            footer="Manage alerts for products that are running low or out of stock."
          >
            <SettingsToggle
              title="Stock notifications"
              description="Receive inventory alerts"
              icon={<Bell size={20} color={Colors.primary} />}
              value={preferences.enabled}
              onValueChange={(value) => {
                void handleNotificationToggle("enabled", value);
              }}
              disabled={notificationsDisabled}
              showDivider
            />

            {phoneAlerts.supported ? (
              <SettingsToggle
                title="Phone notifications"
                description="Also show new alerts on this phone"
                icon={<Smartphone size={20} color={Colors.primary} />}
                value={preferences.enabled && phoneAlerts.enabled}
                onValueChange={(value) => {
                  void phoneAlerts.setEnabled(value);
                }}
                disabled={
                  notificationsDisabled ||
                  !preferences.enabled ||
                  phoneAlerts.requesting
                }
                showDivider
              />
            ) : null}

            <SettingsToggle
              title="Low-stock alerts"
              description="When products are running low"
              icon={<Package size={20} color={Colors.primary} />}
              value={preferences.lowStockEnabled}
              onValueChange={(value) => {
                void handleNotificationToggle("lowStockEnabled", value);
              }}
              disabled={notificationsDisabled || !preferences.enabled}
              showDivider
            />

            <SettingsToggle
              title="Out-of-stock alerts"
              description="When products are sold out"
              icon={<Package size={20} color={Colors.primary} />}
              value={preferences.outOfStockEnabled}
              onValueChange={(value) => {
                void handleNotificationToggle("outOfStockEnabled", value);
              }}
              disabled={notificationsDisabled || !preferences.enabled}
              showDivider
            />

            <SettingsRow
              title="Low-stock threshold"
              description="Default for new products"
              icon={<Package size={20} color={Colors.primary} />}
              value={thresholdLabel}
              onPress={handleLowStockThreshold}
              disabled={settingsDisabled}
            />
          </SettingsSection>

          {/* Notification storage error */}

          {notificationError ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Notifications unavailable</Text>

              <Text style={styles.errorMessage}>{notificationError}</Text>

              <Button
                title="Try again"
                variant="outline"
                disabled={notificationsSaving}
                onPress={() => {
                  void retryNotifications();
                }}
              />
            </View>
          ) : null}

          {/* Business data and reports */}

          <SettingsSection title="Data and reports">
            <SettingsRow
              title="Export data"
              description="Export reports as PDF or CSV"
              icon={<Download size={20} color={Colors.primary} />}
              value="PDF / CSV"
              onPress={handleExportData}
            />
          </SettingsSection>

          {/* Account and support */}

          <SettingsSection title="Account and support">
            <SettingsRow
              title="Privacy and security"
              description="Learn how your information is handled"
              icon={<ShieldCheck size={20} color={Colors.primary} />}
              onPress={handlePrivacy}
              showDivider
            />

            <SettingsRow
              title="Help and support"
              description="Get help using Sprout"
              icon={<CircleHelp size={20} color={Colors.primary} />}
              onPress={handleHelp}
              showDivider
            />

            <SettingsRow
              title="About Sprout"
              description={`Version ${appVersion}`}
              icon={<Info size={20} color={Colors.primary} />}
              onPress={handleAbout}
            />
          </SettingsSection>

          {/* Sign-out button */}

          <View style={styles.signOutContainer}>
            <SettingsRow
              title="Sign out"
              icon={<LogOut size={20} color={Colors.error} />}
              destructive
              onPress={handleSignOut}
              showChevron={false}
            />
          </View>

          {/* Application footer */}

          <View style={styles.footer}>
            <Sprout size={30} color={Colors.primary} />

            <Text style={styles.brandName}>sprout</Text>

            <Text style={styles.version}>Version {appVersion}</Text>

            <Text style={styles.tagline}>{appTagline}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Edit Profile modal */}

      <EditProfileModal
        visible={editProfileVisible}
        profile={profile}
        onClose={handleCloseEditProfile}
        onSubmit={handleSaveProfile}
      />

      <EditShopDetailsModal
        visible={shopDetailsVisible}
        shop={shop}
        onClose={handleCloseShopDetails}
        onSubmit={handleSaveShopDetails}
      />

      <ReceiptSettingsModal
        visible={receiptSettingsVisible}
        receipt={receipt}
        shop={shop}
        profile={profile}
        onClose={handleCloseReceiptSettings}
        onSubmit={handleSaveReceiptSettings}
      />

      <LowStockThresholdModal
        visible={thresholdVisible}
        threshold={defaultLowStockThreshold}
        onClose={handleCloseThreshold}
        onSubmit={handleSaveThreshold}
      />

      {infoType !== null && (
        <SettingsInfoModal
          visible={true}
          type={infoType}
          onClose={handleCloseInfo}
        />
      )}
    </SafeAreaView>
  );
}

// Screen styles.

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,

    backgroundColor: Colors.background,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,

    paddingTop: Spacing.lg,

    paddingBottom: Spacing.xxl,
  },

  content: {
    width: "100%",

    maxWidth: 600,

    alignSelf: "center",

    gap: Spacing.sectionGap,
  },

  header: {
    gap: Spacing.xxs,
  },

  screenTitle: {
    fontSize: Typography.size.xxxl,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  screenSubtitle: {
    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.normal,
  },

  profileCard: {
    backgroundColor: Colors.darkGreen,

    borderRadius: Radius.xl,

    padding: Spacing.lg,

    gap: Spacing.md,
  },

  profileRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.md,
  },

  profileImage: {
    width: 56,

    height: 56,

    borderRadius: Radius.full,

    backgroundColor: Colors.primaryLight,

    flexShrink: 0,
  },

  profileInfo: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  profileName: {
    fontSize: Typography.size.xl,

    fontWeight: Typography.weight.bold,

    color: Colors.white,
  },

  profileEmail: {
    fontSize: Typography.size.sm,

    color: Colors.white,

    opacity: 0.85,
  },

  profileRole: {
    fontSize: Typography.size.sm,

    color: Colors.white,

    opacity: 0.75,
  },

  editProfileButton: {
    width: "100%",
  },

  signOutContainer: {
    backgroundColor: Colors.white,

    borderWidth: 1,

    borderColor: Colors.error,

    borderRadius: Radius.lg,

    overflow: "hidden",
  },

  footer: {
    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.xxs,

    paddingVertical: Spacing.md,
  },

  brandName: {
    fontSize: Typography.size.xxl,

    fontWeight: Typography.weight.bold,

    color: Colors.primary,
  },

  version: {
    fontSize: Typography.size.sm,

    color: Colors.textMuted,

    textAlign: "center",
  },

  tagline: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    textAlign: "center",
  },

  loadingContainer: {
    flex: 1,

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.md,
  },

  loadingText: {
    fontSize: Typography.size.md,

    color: Colors.textSecondary,
  },

  errorCard: {
    backgroundColor: Colors.errorLight,

    borderRadius: Radius.lg,

    padding: Spacing.md,

    gap: Spacing.sm,
  },

  errorTitle: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.semibold,

    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,

    color: Colors.error,

    lineHeight: Typography.lineHeight.tight,
  },
});

