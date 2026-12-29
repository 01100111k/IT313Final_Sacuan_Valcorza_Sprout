import { StyleSheet, Text, View } from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type OnboardingProgressProps = {
  step: 1 | 2 | 3;
  label: string;
};

export default function OnboardingProgress({
  step,
  label,
}: OnboardingProgressProps) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`Step ${step} of 3: ${label}`}
    >
      <View style={styles.header}>
        <Text style={styles.stepText}>STEP {step} OF 3</Text>

        <Text style={styles.label}>{label}</Text>
      </View>

      <View style={styles.progressContainer}>
        {[1, 2, 3].map((item) => (
          <View
            key={item}
            style={[styles.segment, item <= step && styles.activeSegment]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },

  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.xs,
  },

  stepText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
    letterSpacing: 0.8,
  },

  label: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  progressContainer: {
    flexDirection: "row",
    gap: Spacing.xs,
  },

  segment: {
    flex: 1,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.border,
  },

  activeSegment: {
    backgroundColor: Colors.primary,
  },
});
