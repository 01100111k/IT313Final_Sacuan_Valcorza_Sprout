import type { ReactNode } from "react";

import {
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

import { Colors } from "../constants/colors";

import { Typography } from "../constants/typography";

import { Radius, Spacing } from "../constants/spacing";

// Settings section properties.

type SettingsSectionProps = {
  title?: string;

  description?: string;

  children: ReactNode;

  footer?: string;

  rightAction?: ReactNode;

  style?: StyleProp<ViewStyle>;

  contentStyle?: StyleProp<ViewStyle>;
};

// Reusable Settings section.

export default function SettingsSection({
  title,
  description,
  children,
  footer,
  rightAction,
  style,
  contentStyle,
}: SettingsSectionProps) {
  const hasHeader = Boolean(title || description || rightAction);

  return (
    <View style={[styles.section, style]}>
      {/* Section header */}

      {hasHeader && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {title ? (
              <Text accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
            ) : null}

            {description ? (
              <Text style={styles.description}>{description}</Text>
            ) : null}
          </View>

          {rightAction ? (
            <View style={styles.rightAction}>{rightAction}</View>
          ) : null}
        </View>
      )}

      {/* Settings container */}

      <View style={[styles.content, contentStyle]}>{children}</View>

      {/* Optional footer information */}

      {footer ? <Text style={styles.footer}>{footer}</Text> : null}
    </View>
  );
}

// Component styles.

const styles = StyleSheet.create({
  section: {
    width: "100%",

    gap: Spacing.sm,
  },

  header: {
    flexDirection: "row",

    alignItems: "flex-start",

    justifyContent: "space-between",

    gap: Spacing.sm,

    paddingHorizontal: Spacing.xxs,
  },

  headerText: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,
  },

  description: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  rightAction: {
    flexShrink: 1,

    maxWidth: "45%",

    alignItems: "flex-end",

    justifyContent: "center",
  },

  content: {
    width: "100%",

    backgroundColor: Colors.white,

    borderWidth: 1,

    borderColor: Colors.border,

    borderRadius: Radius.lg,

    overflow: "hidden",
  },

  footer: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,

    paddingHorizontal: Spacing.xxs,
  },
});
