import { StyleSheet, Text, View } from "react-native";

import { TriangleAlert } from "lucide-react-native";

import Button from "@/components/Button";

import { Colors } from "@/constants/colors";
import { Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type ErrorViewProps = {
  title: string;
  message: string;
  onRetry: () => void;
};

export default function ErrorView({ title, message, onRetry }: ErrorViewProps) {
  return (
    <View style={styles.container}>
      <TriangleAlert size={40} color={Colors.error} />

      <Text style={styles.title}>{title}</Text>

      <Text style={styles.message}>{message}</Text>

      <Button title="Try again" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },

  title: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  message: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
