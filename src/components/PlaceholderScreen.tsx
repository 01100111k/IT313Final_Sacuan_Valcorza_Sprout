import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import Header from "@/components/Header";

type PlaceholderScreenProps = {
  title: string;
  subtitle: string;
  icon: ReactNode;
};

export default function PlaceholderScreen({
  title,
  subtitle,
  icon,
}: PlaceholderScreenProps) {
  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Header title={title} subtitle={subtitle} />

      <View style={styles.content}>
        <View style={styles.iconContainer}>{icon}</View>

        <Text style={styles.title}>{title}</Text>

        <Text style={styles.description}>
          This screen is under development.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.screenPadding,
  },

  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },

  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },

  title: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  description: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
