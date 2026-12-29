import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { Bell } from "lucide-react-native";

import { Colors } from "../constants/colors";

import { Typography } from "../constants/typography";

import { Radius, Spacing } from "../constants/spacing";

// Component props.

type NotificationBellProps = {
  unreadCount: number;

  onPress: () => void;

  disabled?: boolean;

  loading?: boolean;
};

// Notification bell component.

export default function NotificationBell({
  unreadCount,

  onPress,

  disabled = false,

  loading = false,
}: NotificationBellProps) {
  const { width, fontScale } = useWindowDimensions();

  // Responsive sizing.

  const compact = width < 360;

  const largeText = fontScale > 1.3;

  const buttonSize = compact ? 44 : 48;

  const iconSize = compact ? 22 : 24;

  // Normalize notification count.

  const safeCount = Number.isFinite(unreadCount)
    ? Math.max(0, Math.floor(unreadCount))
    : 0;

  // Display a maximum of 99+.

  const badgeLabel = safeCount > 99 ? "99+" : String(safeCount);

  const showBadge = !loading && safeCount > 0;

  // Accessibility label.

  const accessibilityLabel = loading
    ? "Notifications, loading"
    : safeCount === 0
      ? "Notifications, no unread alerts"
      : `Notifications, ${safeCount} unread ${
          safeCount === 1 ? "alert" : "alerts"
        }`;

  // Handle notification navigation.

  function handlePress() {
    if (disabled) {
      return;
    }

    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Opens your notifications"
      accessibilityState={{
        disabled,

        busy: loading,
      }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.container,

        {
          width: buttonSize,

          height: buttonSize,
        },

        pressed && !disabled && styles.pressed,

        disabled && styles.disabled,
      ]}
    >
      {/* Bell icon */}

      <Bell size={iconSize} color={Colors.primary} strokeWidth={2} />

      {/* Unread notification badge */}

      {showBadge && (
        <View
          accessible={false}
          pointerEvents="none"
          style={[
            styles.badge,

            safeCount > 9 && styles.wideBadge,

            safeCount > 99 && styles.maximumBadge,

            largeText && styles.largeTextBadge,
          ]}
        >
          <Text
            style={styles.badgeText}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {badgeLabel}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

// Component styles.

const styles = StyleSheet.create({
  container: {
    position: "relative",

    flexShrink: 0,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.full,

    overflow: "visible",
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  badge: {
    position: "absolute",

    top: -3,

    right: -3,

    minWidth: 20,

    minHeight: 20,

    paddingHorizontal: Spacing.xxs,

    paddingVertical: 1,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor: Colors.primary,

    borderRadius: Radius.full,

    borderWidth: 2,

    borderColor: Colors.background,
  },

  wideBadge: {
    minWidth: 25,
  },

  maximumBadge: {
    minWidth: 32,

    right: -5,
  },

  largeTextBadge: {
    minHeight: 24,

    paddingHorizontal: Spacing.xs,
  },

  badgeText: {
    fontSize: Typography.size.xs,

    fontWeight: Typography.weight.bold,

    color: Colors.white,

    textAlign: "center",

    includeFontPadding: false,
  },
});
