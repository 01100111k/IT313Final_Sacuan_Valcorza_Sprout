import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";

type CardProps = {
  children: ReactNode;
  variant?: "default" | "primary" | "surface" | "warning";
  padding?: number;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function Card({
  children,
  variant = "default",
  padding = Spacing.cardPadding,
  elevated = false,
  style,
}: CardProps) {
  return (
    <View
      style={[
        styles.card,
        styles[variant],
        { padding },
        elevated && styles.elevated,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },

  default: {
    backgroundColor: Colors.white,
    borderColor: Colors.border,
  },

  primary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  surface: {
    backgroundColor: Colors.surface,
    borderColor: Colors.surface,
  },

  warning: {
    backgroundColor: Colors.warningLight,
    borderColor: Colors.warningLight,
  },

  elevated: {
    elevation: 2,
    shadowColor: Colors.darkGreen,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
});
