import { useEffect, useState } from "react";
import {
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { Mail, MailCheck } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/Button";
import Card from "../../components/Card";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

const RESEND_COOLDOWN = 60;

export default function ResetEmailSentScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    email?: string;
  }>();

  const email = typeof params.email === "string" ? params.email : "";

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const handleResend = () => {
    if (countdown > 0 || !email) return;

    // Temporary UI simulation.
    // Actual email sending will use Supabase.

    setCountdown(RESEND_COOLDOWN);

    Alert.alert(
      "Resend requested",
      "This is a UI test. No actual email was sent.",
    );
  };

  const handleBackToLogin = () => {
    router.dismissTo("/login");
  };

  const handleDifferentEmail = () => {
    router.dismissTo("/forgot-password");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.screenContent}>
          <View style={styles.illustration}>
            <View style={styles.iconContainer}>
              <MailCheck size={48} color={Colors.primary} />
            </View>
          </View>

          <View style={styles.heading}>
            <Text style={styles.title}>Check your email</Text>

            <Text style={styles.subtitle}>
              Password reset instructions will be sent to the email address
              below.
            </Text>
          </View>

          <Card style={styles.emailCard}>
            <View style={styles.emailContent}>
              <Mail size={24} color={Colors.primary} />

              <Text selectable style={styles.emailText}>
                {email || "No email provided"}
              </Text>
            </View>
          </Card>

          <View style={styles.resendSection}>
            <Text style={styles.resendDescription}>
              Didn't receive the email? Check your spam or junk folder.
            </Text>

            <Pressable
              onPress={handleResend}
              disabled={countdown > 0 || !email}
              accessibilityRole="button"
              accessibilityState={{
                disabled: countdown > 0 || !email,
              }}
              style={styles.resendButton}
            >
              <Text
                style={[
                  styles.linkText,
                  (countdown > 0 || !email) && styles.disabledText,
                ]}
              >
                {countdown > 0
                  ? `Resend instructions in ${countdown}s`
                  : "Resend instructions"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.actions}>
            <Button title="Back to sign in" onPress={handleBackToLogin} />

            <Pressable
              onPress={handleDifferentEmail}
              accessibilityRole="button"
              style={styles.differentEmailButton}
            >
              <Text style={styles.linkText}>Try a different email</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.screenPadding,
    paddingVertical: Spacing.xl,
  },

  screenContent: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: Spacing.xl,
  },

  illustration: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },

  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    alignItems: "center",
    gap: Spacing.sm,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: 22,
    textAlign: "center",
  },

  emailCard: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryLight,
  },

  emailContent: {
    alignItems: "center",
    gap: Spacing.sm,
  },

  emailText: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
    maxWidth: "100%",
  },

  resendSection: {
    alignItems: "center",
    gap: Spacing.xs,
  },

  resendDescription: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: 22,
    textAlign: "center",
  },

  resendButton: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },

  linkText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
    textAlign: "center",
  },

  disabledText: {
    color: Colors.textMuted,
  },

  actions: {
    gap: Spacing.sm,
  },

  differentEmailButton: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
});
