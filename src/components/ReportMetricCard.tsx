import type { ReactNode } from "react";

import { StyleSheet, Text, View, type ViewStyle } from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

export type ReportMetricVariant = "default" | "success" | "warning" | "error";

type ReportMetricCardProps = {
  label: string;

  value: string | number;

  icon: ReactNode;

  variant?: ReportMetricVariant;

  helperText?: string;

  compact?: boolean;

  style?: ViewStyle;
};

const variantColors = {
  default: {
    background: Colors.primaryLight,
    value: Colors.darkGreen,
  },

  success: {
    background: Colors.primaryLight,
    value: Colors.success,
  },

  warning: {
    background: Colors.warningLight,
    value: Colors.warning,
  },

  error: {
    background: Colors.errorLight,
    value: Colors.error,
  },
};

export default function ReportMetricCard({
  label,
  value,
  icon,
  variant = "default",
  helperText,
  compact = false,
  style,
}: ReportMetricCardProps) {
  const appearance = variantColors[variant];

  return (
    <View
      style={[
        styles.container,

        compact ? styles.compactContainer : styles.regularContainer,

        style,
      ]}
      accessible
      accessibilityLabel={
        `${label}: ${value}` + (helperText ? `. ${helperText}` : "")
      }
    >
      {/* Metric icon */}

      <View
        style={[
          styles.iconContainer,

          {
            backgroundColor: appearance.background,
          },
        ]}
      >
        {icon}
      </View>

      {/* Metric label */}

      <Text style={styles.label}>{label}</Text>

      {/* Actual metric value */}

      <Text
        style={[
          styles.value,

          {
            color: appearance.value,
          },
        ]}
      >
        {value}
      </Text>

      {/* Optional supporting information */}

      {helperText && <Text style={styles.helperText}>{helperText}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,

    borderWidth: 1,

    borderColor: Colors.border,

    borderRadius: Radius.lg,

    padding: Spacing.md,

    gap: Spacing.xs,

    minHeight: 128,

    minWidth: 0,
  },

  regularContainer: {
    flexBasis: "46%",

    flexGrow: 1,
  },

  compactContainer: {
    flexBasis: "100%",

    flexGrow: 1,
  },

  iconContainer: {
    width: 36,

    height: 36,

    borderRadius: Radius.md,

    alignItems: "center",

    justifyContent: "center",
  },

  label: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    flexShrink: 1,
  },

  value: {
    fontSize: Typography.size.xl,

    fontWeight: Typography.weight.bold,

    fontVariant: ["tabular-nums"],

    flexShrink: 1,
  },

  helperText: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    lineHeight: Typography.lineHeight.tight,
  },
});
