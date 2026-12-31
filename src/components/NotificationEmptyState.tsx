import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { BellOff, CircleCheck, Settings } from "lucide-react-native";

import Button from "@/components/Button";

import type { NotificationFilter } from "@/types/notification";

import { Colors } from "@/constants/colors";

import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

// Component props.

type NotificationEmptyStateProps = {
  filter?: NotificationFilter;

  totalCount?: number;

  notificationsEnabled?: boolean;

  onViewAll?: () => void;

  onOpenSettings?: () => void;
};

// Notification empty state component.

export default function NotificationEmptyState({
  filter = "all",

  totalCount = 0,

  notificationsEnabled = true,

  onViewAll,

  onOpenSettings,
}: NotificationEmptyStateProps) {
  const { width, fontScale } = useWindowDimensions();

  // Responsive layout.

  const compact = width < 360 || fontScale > 1.3;

  const iconContainerSize = compact ? 64 : 80;

  const iconSize = compact ? 30 : 36;

  // Determine the current empty state.

  const isDisabled = !notificationsEnabled;

  const isUnreadFilter = filter === "unread";

  // Default empty state.

  let title = "No notifications yet";

  let description =
    "Stock alerts will appear here when your products are running low or out of stock.";

  let EmptyIcon = BellOff;

  let actionLabel: string | undefined;

  let action: (() => void) | undefined;

  // Notifications are disabled.

  if (isDisabled) {
    title = "Notifications are turned off";

    description =
      "Enable notifications in Settings to receive stock alerts and stay updated with your inventory.";

    EmptyIcon = Settings;

    actionLabel = "Open settings";

    action = onOpenSettings;
  }

  // No unread notifications.
  else if (isUnreadFilter) {
    title = "You're all caught up!";

    description =
      totalCount > 0
        ? "You've read all your current notifications. New stock alerts will appear here."
        : "You have no unread stock alerts right now.";

    EmptyIcon = CircleCheck;

    if (totalCount > 0) {
      actionLabel = "View all notifications";

      action = onViewAll;
    }
  }

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      {/* Empty state icon */}

      <View
        style={[
          styles.iconContainer,

          {
            width: iconContainerSize,

            height: iconContainerSize,
          },
        ]}
      >
        <EmptyIcon size={iconSize} color={Colors.primary} strokeWidth={1.8} />
      </View>

      {/* Empty state title */}

      <Text
        style={[styles.title, compact && styles.compactTitle]}
        accessibilityRole="header"
      >
        {title}
      </Text>

      {/* Empty state description */}

      <Text style={styles.description}>{description}</Text>

      {/* Optional action button */}

      {actionLabel && action && (
        <View style={styles.actionContainer}>
          <Button
            title={actionLabel}
            variant="outline"
            onPress={action}
            style={styles.actionButton}
          />
        </View>
      )}
    </View>
  );
}

// Component styles.

const styles = StyleSheet.create({
  container: {
    width: "100%",

    backgroundColor: Colors.white,

    borderRadius: Radius.xl,

    borderWidth: 1,

    borderColor: Colors.border,

    alignItems: "center",

    justifyContent: "center",

    paddingHorizontal: Spacing.xl,

    paddingVertical: Spacing.xxxl,

    gap: Spacing.md,
  },

  compactContainer: {
    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.xxl,

    gap: Spacing.sm,
  },

  iconContainer: {
    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.full,

    alignItems: "center",

    justifyContent: "center",

    marginBottom: Spacing.xs,
  },

  title: {
    fontSize: Typography.size.xl,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,

    textAlign: "center",
  },

  compactTitle: {
    fontSize: Typography.size.lg,
  },

  description: {
    width: "100%",

    maxWidth: 320,

    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.normal,

    textAlign: "center",
  },

  actionContainer: {
    width: "100%",

    maxWidth: 280,

    marginTop: Spacing.xs,
  },

  actionButton: {
    width: "100%",
  },
});
