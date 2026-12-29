import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    RotateCcw,
} from "lucide-react-native";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

// Component properties.

type ReportDateNavigatorProps = {
  label: string;

  canGoNext: boolean;

  isCurrentPeriod: boolean;

  onPrevious: () => void;

  onNext: () => void;

  onCurrent: () => void;

  disabled?: boolean;
};

export default function ReportDateNavigator({
  label,
  canGoNext,
  isCurrentPeriod,
  onPrevious,
  onNext,
  onCurrent,
  disabled = false,
}: ReportDateNavigatorProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  const nextDisabled = disabled || !canGoNext;

  return (
    <View style={[styles.container, disabled && styles.disabledContainer]}>
      <View style={styles.navigationRow}>
        {/* Previous period button */}

        <Pressable
          onPress={onPrevious}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Previous reporting period"
          accessibilityState={{
            disabled,
          }}
          style={({ pressed }) => [
            styles.arrowButton,

            disabled && styles.disabledButton,

            pressed && !disabled && styles.pressedButton,
          ]}
        >
          <ChevronLeft
            size={24}
            color={disabled ? Colors.disabled : Colors.primary}
          />
        </Pressable>

        {/* Selected report date */}

        <View style={styles.dateContent}>
          <View style={styles.dateLabelRow}>
            {!compact && <CalendarDays size={16} color={Colors.primary} />}

            <Text
              style={[styles.dateLabel, compact && styles.compactDateLabel]}
              accessibilityLiveRegion="polite"
            >
              {label}
            </Text>
          </View>

          <Text style={styles.periodStatus}>
            {isCurrentPeriod ? "Current period" : "Previous period"}
          </Text>
        </View>

        {/* Next period button */}

        <Pressable
          onPress={onNext}
          disabled={nextDisabled}
          accessibilityRole="button"
          accessibilityLabel="Next reporting period"
          accessibilityState={{
            disabled: nextDisabled,
          }}
          style={({ pressed }) => [
            styles.arrowButton,

            nextDisabled && styles.disabledButton,

            pressed && !nextDisabled && styles.pressedButton,
          ]}
        >
          <ChevronRight
            size={24}
            color={nextDisabled ? Colors.disabled : Colors.primary}
          />
        </Pressable>
      </View>

      {/* Return to the current period */}

      {!isCurrentPeriod && (
        <View style={styles.resetContainer}>
          <Pressable
            onPress={onCurrent}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Return to current reporting period"
            accessibilityState={{
              disabled,
            }}
            style={({ pressed }) => [
              styles.resetButton,

              pressed && !disabled && styles.pressedButton,
            ]}
          >
            <RotateCcw size={15} color={Colors.primary} />

            <Text style={styles.resetText}>Return to current period</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",

    backgroundColor: Colors.white,

    borderWidth: 1,

    borderColor: Colors.border,

    borderRadius: Radius.lg,

    padding: Spacing.sm,
  },

  navigationRow: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.xs,
  },

  arrowButton: {
    width: 44,

    height: 44,

    flexShrink: 0,

    borderRadius: Radius.md,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",
  },

  disabledButton: {
    backgroundColor: Colors.background,
  },

  dateContent: {
    flex: 1,

    minWidth: 0,

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.xxs,
  },

  dateLabelRow: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.xs,

    width: "100%",
  },

  dateLabel: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,

    textAlign: "center",

    flexShrink: 1,
  },

  compactDateLabel: {
    fontSize: Typography.size.sm,
  },

  periodStatus: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,

    textAlign: "center",
  },

  resetContainer: {
    borderTopWidth: 1,

    borderTopColor: Colors.border,

    marginTop: Spacing.sm,

    paddingTop: Spacing.xxs,
  },

  resetButton: {
    minHeight: 44,

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    gap: Spacing.xs,

    paddingHorizontal: Spacing.sm,

    paddingVertical: Spacing.xs,
  },

  resetText: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.medium,

    color: Colors.primary,

    textAlign: "center",

    flexShrink: 1,
  },

  pressedButton: {
    opacity: 0.7,
  },

  disabledContainer: {
    opacity: 0.5,
  },
});
