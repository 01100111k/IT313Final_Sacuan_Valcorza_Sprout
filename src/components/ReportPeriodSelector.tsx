import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import type { ReportPeriod } from "../types/report";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

// Component properties.

type ReportPeriodSelectorProps = {
  period: ReportPeriod;

  onChange: (period: ReportPeriod) => void;

  disabled?: boolean;
};

// Available reporting periods.

const periods: {
  label: string;
  value: ReportPeriod;
}[] = [
  {
    label: "Daily",
    value: "daily",
  },
  {
    label: "Weekly",
    value: "weekly",
  },
  {
    label: "Monthly",
    value: "monthly",
  },
  {
    label: "Yearly",
    value: "yearly",
  },
];

export default function ReportPeriodSelector({
  period,
  onChange,
  disabled = false,
}: ReportPeriodSelectorProps) {
  const { width, fontScale } = useWindowDimensions();

  // Use two columns on smaller screens
  // or when larger accessibility fonts
  // are enabled.

  const compact = width < 360 || fontScale > 1.3;

  return (
    <View style={[styles.container, disabled && styles.disabledContainer]}>
      {periods.map((item) => {
        const active = period === item.value;

        return (
          <Pressable
            key={item.value}
            disabled={disabled}
            onPress={() => {
              if (item.value !== period) {
                onChange(item.value);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`${item.label} reports`}
            accessibilityState={{
              selected: active,
              disabled,
            }}
            style={({ pressed }) => [
              styles.periodButton,

              compact ? styles.compactButton : styles.regularButton,

              active && styles.activeButton,

              pressed && !disabled && styles.pressedButton,
            ]}
          >
            <Text style={[styles.periodText, active && styles.activeText]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",

    flexWrap: "wrap",

    backgroundColor: Colors.surface,

    borderRadius: Radius.lg,

    padding: Spacing.xxs,

    gap: Spacing.xxs,

    width: "100%",
  },

  periodButton: {
    minHeight: 44,

    alignItems: "center",

    justifyContent: "center",

    paddingVertical: Spacing.sm,

    paddingHorizontal: Spacing.xxs,

    borderRadius: Radius.md,
  },

  regularButton: {
    flex: 1,

    minWidth: 0,
  },

  compactButton: {
    flexBasis: "48%",

    flexGrow: 1,
  },

  activeButton: {
    backgroundColor: Colors.primary,
  },

  periodText: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.medium,

    color: Colors.textSecondary,

    textAlign: "center",

    flexShrink: 1,
  },

  activeText: {
    color: Colors.white,

    fontWeight: Typography.weight.semibold,
  },

  pressedButton: {
    opacity: 0.75,
  },

  disabledContainer: {
    opacity: 0.5,
  },
});
