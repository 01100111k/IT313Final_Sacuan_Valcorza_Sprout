import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import {
    Check,
    PackagePlus,
    PackageX,
    TriangleAlert,
} from "lucide-react-native";

import Button from "@/components/Button";

import ProductAvatar from "@/components/ProductAvatar";

import type { AppNotification } from "@/types/notification";

import { formatNotificationTime } from "@/utils/notificationUtils";

import { Colors } from "@/constants/colors";

import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

// Component props.

type NotificationCardProps = {
  notification: AppNotification;

  onMarkAsRead: (notificationId: string) => void;

  onUpdateStock: (productId: string) => void;

  disabled?: boolean;
};

// Notification card component.

export default function NotificationCard({
  notification,

  onMarkAsRead,

  onUpdateStock,

  disabled = false,
}: NotificationCardProps) {
  const { width, fontScale } = useWindowDimensions();

  // Adapt to smaller phones
  // and larger accessibility text.

  const compact = width < 360 || fontScale > 1.3;

  const isCritical = notification.type === "out_of_stock";

  const isUnread = !notification.isRead;

  const isResolved = notification.status === "resolved";

  const alertColor = isCritical ? Colors.error : Colors.warning;

  const alertBackground = isCritical ? Colors.errorLight : Colors.warningLight;

  const AlertIcon = isCritical ? PackageX : TriangleAlert;

  const stockLabel = isCritical ? "Out of stock" : "Low stock";

  const unitLabel = notification.stock === 1 ? "unit" : "units";

  // Mark the notification as read.

  function handleMarkAsRead() {
    if (disabled || notification.isRead || isResolved) {
      return;
    }

    onMarkAsRead(notification.id);
  }

  // Open the product restock action.

  function handleUpdateStock() {
    if (disabled || isResolved) {
      return;
    }

    onUpdateStock(notification.productId);
  }

  return (
    <View
      style={[
        styles.container,

        isUnread && !isResolved && styles.unreadContainer,
      ]}
    >
      {/* Notification header */}

      <View style={styles.header}>
        <View
          style={[
            styles.alertIcon,

            {
              backgroundColor: alertBackground,
            },
          ]}
        >
          <AlertIcon size={24} color={alertColor} />
        </View>

        <View style={styles.headerContent}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{notification.title}</Text>

            {isUnread && !isResolved && (
              <View
                style={styles.unreadDot}
                accessible
                accessibilityLabel="Unread notification"
              />
            )}
          </View>

          <Text style={styles.message}>{notification.message}</Text>

          <Text style={styles.timestamp}>
            {formatNotificationTime(notification.updatedAt)}
          </Text>
        </View>
      </View>

      {/* Product information */}

      <View style={[styles.productCard, compact && styles.compactProductCard]}>
        <View style={styles.productRow}>
          <ProductAvatar
            name={notification.productName}
            category={notification.category}
            imageUri={notification.imageUri}
            size={44}
          />

          <View style={styles.productDetails}>
            <Text style={styles.productName}>{notification.productName}</Text>

            <Text style={styles.productStock}>
              {notification.stock} {unitLabel} remaining
            </Text>

            <Text style={styles.threshold}>
              Threshold: {notification.threshold} units
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.stockBadge,

            {
              backgroundColor: alertBackground,
            },

            compact && styles.compactStockBadge,
          ]}
        >
          <Text
            style={[
              styles.stockBadgeText,

              {
                color: alertColor,
              },
            ]}
          >
            {stockLabel}
          </Text>
        </View>
      </View>

      {/* Notification actions */}

      {!isResolved && (
        <View style={[styles.actions, compact && styles.compactActions]}>
          <Button
            title="Update stock"
            onPress={handleUpdateStock}
            disabled={disabled}
            icon={<PackagePlus size={18} color={Colors.white} />}
            style={compact ? styles.fullWidthButton : styles.primaryButton}
          />

          {isUnread ? (
            <Button
              title="Mark as read"
              variant="outline"
              onPress={handleMarkAsRead}
              disabled={disabled}
              style={compact ? styles.fullWidthButton : styles.secondaryButton}
            />
          ) : (
            <View style={styles.readStatus}>
              <Check size={16} color={Colors.primary} />

              <Text style={styles.readStatusText}>Read</Text>
            </View>
          )}
        </View>
      )}

      {/* Resolved status */}

      {isResolved && (
        <View style={styles.resolvedStatus}>
          <Check size={18} color={Colors.success} />

          <Text style={styles.resolvedText}>Resolved</Text>
        </View>
      )}
    </View>
  );
}

// Component styles.

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,

    borderRadius: Radius.lg,

    borderWidth: 1,

    borderColor: Colors.border,

    padding: Spacing.md,

    gap: Spacing.md,
  },

  unreadContainer: {
    borderColor: Colors.primary,
  },

  header: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.sm,
  },

  alertIcon: {
    width: 44,

    height: 44,

    borderRadius: Radius.md,

    alignItems: "center",

    justifyContent: "center",
  },

  headerContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  titleRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.xs,
  },

  title: {
    flex: 1,

    fontSize: Typography.size.base,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  unreadDot: {
    width: 8,

    height: 8,

    borderRadius: Radius.full,

    backgroundColor: Colors.primary,
  },

  message: {
    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  timestamp: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    marginTop: Spacing.xxs,
  },

  productCard: {
    flexDirection: "row",

    alignItems: "center",

    backgroundColor: Colors.background,

    borderRadius: Radius.md,

    padding: Spacing.sm,

    gap: Spacing.xs,
  },

  compactProductCard: {
    flexDirection: "column",

    alignItems: "stretch",
  },

  productRow: {
    flex: 1,

    flexDirection: "row",

    alignItems: "center",

    minWidth: 0,

    gap: Spacing.xs,
  },

  productDetails: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  productName: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,
  },

  productStock: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,
  },

  threshold: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,
  },

  stockBadge: {
    maxWidth: "40%",

    paddingHorizontal: Spacing.xs,

    paddingVertical: Spacing.xxs,

    borderRadius: Radius.sm,
  },

  compactStockBadge: {
    maxWidth: "100%",

    alignSelf: "flex-start",
  },

  stockBadgeText: {
    fontSize: Typography.size.xs,

    fontWeight: Typography.weight.semibold,

    textAlign: "center",
  },

  actions: {
    flexDirection: "row",

    flexWrap: "wrap",

    alignItems: "center",

    gap: Spacing.xs,
  },

  compactActions: {
    flexDirection: "column",

    alignItems: "stretch",
  },

  primaryButton: {
    flexGrow: 1,

    flexBasis: 140,
  },

  secondaryButton: {
    flexGrow: 1,

    flexBasis: 120,
  },

  fullWidthButton: {
    width: "100%",
  },

  readStatus: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.xxs,

    minHeight: 44,

    paddingHorizontal: Spacing.sm,
  },

  readStatusText: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.medium,

    color: Colors.primary,
  },

  resolvedStatus: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.md,

    padding: Spacing.sm,

    gap: Spacing.xs,
  },

  resolvedText: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,

    color: Colors.success,
  },
});
