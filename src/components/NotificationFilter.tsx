import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { Bell, BellRing } from "lucide-react-native";

import type { NotificationFilter as FilterType } from "../types/notification";

import { Colors } from "../constants/colors";

import { Typography } from "../constants/typography";

import { Radius, Spacing } from "../constants/spacing";

// Component props.

type NotificationFilterProps = {
  filter: FilterType;

  totalCount: number;

  unreadCount: number;

  onChange: (filter: FilterType) => void;

  disabled?: boolean;
};

// Filter option structure.

type FilterOption = {
  value: FilterType;

  label: string;

  count: number;

  icon: typeof Bell;
};

// Notification filter component.

export default function NotificationFilter({
  filter,

  totalCount,

  unreadCount,

  onChange,

  disabled = false,
}: NotificationFilterProps) {
  const { width, fontScale } = useWindowDimensions();

  // Adapt to smaller phones
  // and accessibility font sizes.

  const compact = width < 360 || fontScale > 1.3;

  // Available filter options.

  const options: FilterOption[] = [
    {
      value: "all",

      label: "All",

      count: totalCount,

      icon: Bell,
    },

    {
      value: "unread",

      label: "Unread",

      count: unreadCount,

      icon: BellRing,
    },
  ];

  // Format large notification counts.

  function formatCount(count: number): string {
    return count > 99 ? "99+" : String(Math.max(0, count));
  }

  // Change selected filter.

  function handleChange(value: FilterType) {
    if (disabled || value === filter) {
      return;
    }

    onChange(value);
  }

  return (
    <View
      style={[
        styles.container,

        compact && styles.compactContainer,

        disabled && styles.disabledContainer,
      ]}
    >
      {options.map((option) => {
        const selected = filter === option.value;

        const Icon = option.icon;

        const textColor = selected ? Colors.white : Colors.darkGreen;

        return (
          <Pressable
            key={option.value}
            onPress={() => handleChange(option.value)}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityLabel={`${option.label}, ${option.count} notifications`}
            accessibilityState={{
              selected,

              disabled,
            }}
            style={({ pressed }) => [
              styles.filterButton,

              compact && styles.compactButton,

              selected && styles.selectedButton,

              pressed && !disabled && styles.pressedButton,
            ]}
          >
            {!compact && <Icon size={18} color={textColor} />}

            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {option.label}
            </Text>

            <View
              style={[styles.countBadge, selected && styles.selectedCountBadge]}
            >
              <Text
                style={[styles.countText, selected && styles.selectedCountText]}
              >
                {formatCount(option.count)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Component styles.

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",

    backgroundColor: Colors.surface,

    borderRadius: Radius.lg,

    padding: Spacing.xxs,

    gap: Spacing.xxs,
  },

  compactContainer: {
    borderRadius: Radius.md,
  },

  disabledContainer: {
    opacity: 0.6,
  },

  filterButton: {
    flex: 1,

    minWidth: 0,

    minHeight: 48,

    flexDirection: "row",

    flexWrap: "wrap",

    alignItems: "center",

    justifyContent: "center",

    paddingHorizontal: Spacing.sm,

    paddingVertical: Spacing.xs,

    borderRadius: Radius.md,

    gap: Spacing.xs,
  },

  compactButton: {
    paddingHorizontal: Spacing.xxs,

    gap: Spacing.xxs,
  },

  selectedButton: {
    backgroundColor: Colors.primary,
  },

  pressedButton: {
    opacity: 0.8,
  },

  label: {
    flexShrink: 1,

    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,

    textAlign: "center",
  },

  selectedLabel: {
    color: Colors.white,
  },

  countBadge: {
    minWidth: 24,

    minHeight: 24,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor: Colors.white,

    borderRadius: Radius.full,

    paddingHorizontal: Spacing.xs,

    paddingVertical: Spacing.xxs,
  },

  selectedCountBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.20)",
  },

  countText: {
    fontSize: Typography.size.xs,

    fontWeight: Typography.weight.bold,

    color: Colors.primary,

    textAlign: "center",
  },

  selectedCountText: {
    color: Colors.white,
  },
});
