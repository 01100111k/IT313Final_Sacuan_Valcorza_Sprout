import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { useCallback, useState } from "react";

import { useRouter } from "expo-router";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    ArrowLeft,
    Bell,
    BellRing,
    CheckCheck,
    CircleAlert,
    PackageX,
    TriangleAlert,
} from "lucide-react-native";

import Button from "../../components/Button";
import NotificationCard from "../../components/NotificationCard";
import NotificationEmptyState from "../../components/NotificationEmptyState";
import NotificationFilter from "../../components/NotificationFilter";
import RestockModal from "../../components/RestockModal";
import { useBusiness } from "../../context/BusinessContext";

import useNotifications from "../../hooks/useNotifications";

import { Colors } from "../../constants/colors";

import { Typography } from "../../constants/typography";

import { Radius, Spacing } from "../../constants/spacing";

// Notifications screen.

export default function NotificationsScreen() {
  const router = useRouter();

  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  const {
    loading,
    saving,
    storageError,

    filteredNotifications,

    totalCount,
    unreadCount,
    lowStockCount,
    outOfStockCount,

    preferences,

    filter,
    changeFilter,
    showAllNotifications,

    markAsRead,
    markAllAsRead,

    refreshNotifications,
    retryLoading,
  } = useNotifications();

  const [refreshing, setRefreshing] = useState(false);
  const {
    products,
    restockProduct,
    loading: businessLoading,
    storageError: businessError,
  } = useBusiness();
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  );
  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? null;
  const stockActionsDisabled = businessLoading || Boolean(businessError);

  // Return to the previous screen.

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }

  // Open Settings.

  function handleOpenSettings() {
    router.replace("/settings");
  }

  // Handle notification errors.

  function showError(error: unknown) {
    Alert.alert(
      "Something went wrong",

      error instanceof Error ? error.message : "Please try again.",
    );
  }

  // Mark an individual notification
  // as read.

  async function handleMarkAsRead(notificationId: string) {
    if (loading || saving) {
      return;
    }

    try {
      await markAsRead(notificationId);
    } catch (error) {
      showError(error);
    }
  }

  // Mark all active notifications
  // as read.

  async function handleMarkAllAsRead() {
    if (loading || saving || unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead();
    } catch (error) {
      showError(error);
    }
  }

  // Open the existing restock form for the selected product.
  function handleUpdateStock(productId: string) {
    if (loading || saving || businessLoading) return;
    if (businessError) {
      Alert.alert("Inventory unavailable", businessError);
      return;
    }
    if (!products.some((product) => product.id === productId)) {
      Alert.alert(
        "Product unavailable",
        "This product no longer exists. Refresh your notifications.",
      );
      return;
    }
    setSelectedProductId(productId);
  }

  function handleCloseRestock() {
    setSelectedProductId(null);
  }

  async function handleRestock(
    productId: string,
    quantity: number,
  ): Promise<void> {
    // Let the modal display any inventory save errors.
    await restockProduct(productId, quantity);
    // NotificationContext automatically synchronizes the updated inventory.
  }

  // Refresh notification records.

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);

    try {
      if (storageError) {
        await retryLoading();
      } else {
        await refreshNotifications();
      }
    } catch (error) {
      Alert.alert(
        "Unable to refresh",

        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setRefreshing(false);
    }
  }, [storageError, retryLoading, refreshNotifications]);

  // Retry notification storage.

  async function handleRetry() {
    try {
      await retryLoading();
    } catch (error) {
      showError(error);
    }
  }

  // Summary card text.

  const summaryTitle = !preferences.enabled
    ? "Notifications are off"
    : unreadCount === 0
      ? "You're up to date!"
      : `${unreadCount} unread ${
          unreadCount === 1 ? "notification" : "notifications"
        }`;

  const summaryDescription = !preferences.enabled
    ? "Enable alerts in Settings."
    : unreadCount === 0
      ? "You have no unread stock alerts."
      : "Keep track of your stock alerts.";

  const SummaryIcon = unreadCount > 0 && preferences.enabled ? BellRing : Bell;

  // Render the notification summary
  // and filter controls.

  function renderListHeader() {
    return (
      <View style={styles.listHeader}>
        {/* Notification summary */}

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryIcon}>
              <SummaryIcon size={24} color={Colors.white} />
            </View>

            <View style={styles.summaryContent}>
              <Text style={styles.summaryTitle}>{summaryTitle}</Text>

              <Text style={styles.summaryDescription}>
                {summaryDescription}
              </Text>
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View
            style={[styles.summaryMetrics, compact && styles.compactMetrics]}
          >
            {/* Low-stock count */}

            <View style={styles.metric}>
              <View style={styles.metricLabelRow}>
                <TriangleAlert size={16} color="#F2D3A5" />

                <Text style={styles.metricLabel}>Low stock</Text>
              </View>

              <Text style={styles.metricValue}>{lowStockCount}</Text>
            </View>

            {/* Out-of-stock count */}

            <View style={styles.metric}>
              <View style={styles.metricLabelRow}>
                <PackageX size={16} color="#F4B8B8" />

                <Text style={styles.metricLabel}>Out of stock</Text>
              </View>

              <Text style={styles.metricValue}>{outOfStockCount}</Text>
            </View>
          </View>
        </View>

        {/* Storage error message */}

        {storageError && (
          <View style={styles.errorCard}>
            <View style={styles.errorHeader}>
              <CircleAlert size={20} color={Colors.error} />

              <Text style={styles.errorTitle}>
                Unable to load or update alerts
              </Text>
            </View>

            <Text style={styles.errorMessage}>{storageError}</Text>

            <Button
              title="Try again"
              variant="outline"
              onPress={handleRetry}
              disabled={loading || saving}
            />
          </View>
        )}

        {/* Notification filters */}

        <NotificationFilter
          filter={filter}
          totalCount={totalCount}
          unreadCount={unreadCount}
          onChange={changeFilter}
          disabled={loading}
        />

        {/* Stock alerts section */}

        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleGroup}>
            <Text style={styles.sectionTitle}>Stock alerts</Text>

            <Text style={styles.sectionCount}>
              {filteredNotifications.length}{" "}
              {filteredNotifications.length === 1
                ? "notification"
                : "notifications"}
            </Text>
          </View>

          {unreadCount > 0 && (
            <Pressable
              onPress={handleMarkAllAsRead}
              disabled={loading || saving}
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications as read"
              style={({ pressed }) => [
                styles.markAllButton,

                pressed && styles.pressed,

                (loading || saving) && styles.disabled,
              ]}
            >
              <CheckCheck size={17} color={Colors.primary} />

              <Text style={styles.markAllText}>Mark all as read</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.screen}>
        {/* Screen header */}

        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={4}
            style={({ pressed }) => [
              styles.backButton,

              pressed && styles.pressed,
            ]}
          >
            <ArrowLeft size={24} color={Colors.darkGreen} />
          </Pressable>

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle} accessibilityRole="header">
              Notifications
            </Text>

            <Text style={styles.headerSubtitle}>
              Stay updated with your business.
            </Text>
          </View>
        </View>

        {/* Loading state */}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />

            <Text style={styles.loadingText}>Loading notifications...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredNotifications}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <NotificationCard
                notification={item}
                onMarkAsRead={handleMarkAsRead}
                onUpdateStock={handleUpdateStock}
                disabled={saving || stockActionsDisabled}
              />
            )}
            ListHeaderComponent={renderListHeader()}
            ListEmptyComponent={() =>
              storageError ? null : (
                <NotificationEmptyState
                  filter={filter}
                  totalCount={totalCount}
                  notificationsEnabled={preferences.enabled}
                  onViewAll={showAllNotifications}
                  onOpenSettings={handleOpenSettings}
                />
              )
            }
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[Colors.primary]}
                tintColor={Colors.primary}
              />
            }
            initialNumToRender={6}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
      <RestockModal
        visible={selectedProductId !== null && selectedProduct !== null}
        product={selectedProduct}
        onClose={handleCloseRestock}
        onSubmit={handleRestock}
      />
    </SafeAreaView>
  );
}

// Screen styles.

const styles = StyleSheet.create({
  container: {
    flex: 1,

    backgroundColor: Colors.background,
  },

  screen: {
    flex: 1,

    width: "100%",

    maxWidth: 720,

    alignSelf: "center",
  },

  header: {
    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.md,

    gap: Spacing.sm,
  },

  backButton: {
    width: 48,

    height: 48,

    borderRadius: Radius.full,

    backgroundColor: Colors.surface,

    alignItems: "center",

    justifyContent: "center",
  },

  headerContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  headerTitle: {
    fontSize: Typography.size.xxl,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  headerSubtitle: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,
  },

  listContent: {
    flexGrow: 1,

    paddingHorizontal: Spacing.md,

    paddingTop: Spacing.xs,

    paddingBottom: Spacing.xxl,
  },

  listHeader: {
    gap: Spacing.lg,

    marginBottom: Spacing.md,
  },

  summaryCard: {
    backgroundColor: Colors.darkGreen,

    borderRadius: Radius.xl,

    padding: Spacing.lg,

    gap: Spacing.md,
  },

  summaryHeader: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.sm,
  },

  summaryIcon: {
    width: 48,

    height: 48,

    borderRadius: Radius.full,

    backgroundColor: "rgba(255,255,255,0.12)",

    alignItems: "center",

    justifyContent: "center",
  },

  summaryContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  summaryTitle: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.white,
  },

  summaryDescription: {
    fontSize: Typography.size.sm,

    color: "#D4E2D8",

    lineHeight: Typography.lineHeight.tight,
  },

  summaryDivider: {
    height: 1,

    backgroundColor: "rgba(255,255,255,0.16)",
  },

  summaryMetrics: {
    flexDirection: "row",

    gap: Spacing.md,
  },

  compactMetrics: {
    flexDirection: "column",
  },

  metric: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xs,
  },

  metricLabelRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.xs,
  },

  metricLabel: {
    flexShrink: 1,

    fontSize: Typography.size.sm,

    color: "#D4E2D8",
  },

  metricValue: {
    fontSize: Typography.size.xxl,

    fontWeight: Typography.weight.bold,

    color: Colors.white,
  },

  sectionHeader: {
    flexDirection: "row",

    flexWrap: "wrap",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.xs,
  },

  sectionTitleGroup: {
    flexGrow: 1,

    gap: Spacing.xxs,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  sectionCount: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,
  },

  markAllButton: {
    flexDirection: "row",

    alignItems: "center",

    minHeight: 44,

    gap: Spacing.xxs,

    paddingVertical: Spacing.xs,
  },

  markAllText: {
    flexShrink: 1,

    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,

    color: Colors.primary,
  },

  separator: {
    height: Spacing.md,
  },

  loadingContainer: {
    flex: 1,

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.md,

    padding: Spacing.lg,
  },

  loadingText: {
    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    textAlign: "center",
  },

  errorCard: {
    backgroundColor: Colors.errorLight,

    borderRadius: Radius.lg,

    padding: Spacing.md,

    gap: Spacing.sm,
  },

  errorHeader: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.xs,
  },

  errorTitle: {
    flex: 1,

    fontSize: Typography.size.md,

    fontWeight: Typography.weight.bold,

    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,

    color: Colors.error,
  },

  pressed: {
    opacity: 0.7,
  },

  disabled: {
    opacity: 0.5,
  },
});

