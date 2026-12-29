import type { ReactNode } from "react";

import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

import { ChevronRight } from "lucide-react-native";

import { Colors } from "../constants/colors";

import { Typography } from "../constants/typography";

import { Radius, Spacing } from "../constants/spacing";

// Settings row properties.

type SettingsRowProps = {
  title: string;

  description?: string;

  icon?: ReactNode;

  value?: string;

  onPress?: () => void;

  showChevron?: boolean;

  disabled?: boolean;

  destructive?: boolean;

  showDivider?: boolean;

  rightContent?: ReactNode;

  style?: StyleProp<ViewStyle>;
};

// Reusable Settings row.

export default function SettingsRow({
  title,
  description,
  icon,
  value,
  onPress,
  showChevron,
  disabled = false,
  destructive = false,
  showDivider = false,
  rightContent,
  style,
}: SettingsRowProps) {
  const { width, fontScale } = useWindowDimensions();

  // Adjust the layout for smaller phones
  // and larger accessibility text.

  const compact = width < 360 || fontScale > 1.3;

  const interactive = typeof onPress === "function";

  const shouldShowChevron = showChevron ?? interactive;

  const titleColor = destructive ? Colors.error : Colors.darkGreen;

  const iconBackground = destructive ? Colors.errorLight : Colors.primaryLight;

  const chevronColor = destructive ? Colors.error : Colors.textMuted;

  // Shared row content.

  const content = (
    <>
      {/* Leading icon */}

      {icon && (
        <View
          style={[
            styles.iconContainer,

            {
              backgroundColor: iconBackground,
            },
          ]}
        >
          {icon}
        </View>
      )}

      {/* Title and description */}

      <View style={styles.textContainer}>
        <Text
          style={[
            styles.title,

            {
              color: titleColor,
            },
          ]}
        >
          {title}
        </Text>

        {description ? (
          <Text style={styles.description}>{description}</Text>
        ) : null}

        {/* Display the value below the title
            on smaller screens. */}

        {compact && value ? (
          <Text style={styles.compactValue}>{value}</Text>
        ) : null}
      </View>

      {/* Right-side content */}

      <View style={styles.rightContainer}>
        {!compact && value ? <Text style={styles.value}>{value}</Text> : null}

        {rightContent}

        {shouldShowChevron && <ChevronRight size={18} color={chevronColor} />}
      </View>
    </>
  );

  return (
    <View style={style}>
      {interactive ? (
        <Pressable
          onPress={onPress}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={[title, description, value]
            .filter(Boolean)
            .join(", ")}
          accessibilityState={{
            disabled,
          }}
          style={({ pressed }) => [
            styles.row,

            pressed && styles.pressed,

            disabled && styles.disabled,
          ]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={[styles.row, disabled && styles.disabled]}>{content}</View>
      )}

      {/* Optional separator */}

      {showDivider && <View style={styles.divider} />}
    </View>
  );
}

// Component styles.

const styles = StyleSheet.create({
  row: {
    minHeight: 64,

    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: Spacing.md,

    paddingVertical: Spacing.sm,

    gap: Spacing.sm,
  },

  iconContainer: {
    width: 44,

    height: 44,

    borderRadius: Radius.md,

    alignItems: "center",

    justifyContent: "center",

    flexShrink: 0,
  },

  textContainer: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,
  },

  description: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  rightContainer: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "flex-end",

    flexShrink: 1,

    gap: Spacing.xs,
  },

  value: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    fontWeight: Typography.weight.medium,

    flexShrink: 1,

    maxWidth: 120,

    textAlign: "right",
  },

  compactValue: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    fontWeight: Typography.weight.medium,
  },

  divider: {
    height: StyleSheet.hairlineWidth,

    backgroundColor: Colors.border,

    marginHorizontal: Spacing.md,
  },

  pressed: {
    backgroundColor: Colors.primaryLight,
  },

  disabled: {
    opacity: 0.5,
  },
});
