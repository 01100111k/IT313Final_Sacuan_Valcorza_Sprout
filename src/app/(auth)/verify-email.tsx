import { useEffect, useState } from "react";
import {
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { ArrowLeft, MailCheck } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/Button";
import OnboardingProgress from "../../components/OnboardingProgress";
import VerificationCodeInput from "../../components/VerificationCodeInput";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

const RESEND_COOLDOWN = 60;

// Temporary verification code for UI testing.
const DEMO_CODE = "123456";

export default function VerifyEmailScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    email?: string;
  }>();

  const email = typeof params.email === "string" ? params.email : "";

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = () => {
    setCodeError("");

    if (!email) {
      setCodeError("Email address is missing. Please sign up again.");
      return;
    }

    if (code.length !== 6) {
      setCodeError("Please enter the complete 6-digit code.");
      return;
    }

    if (code !== DEMO_CODE) {
      setCodeError("Incorrect verification code. Please try again.");
      return;
    }

    Keyboard.dismiss();

    // Temporary onboarding navigation.
    // Real verification will use Supabase.

    setCode("");

    router.replace({
      pathname: "/setup-name",
      params: {
        email,
      },
    });
  };

  const handleResend = () => {
    if (countdown > 0 || !email) return;

    setCode("");
    setCodeError("");
    setCountdown(RESEND_COOLDOWN);

    Alert.alert(
      "Resend requested",
      "This is a UI test. No actual verification email was sent.",
    );
  };

  const handleBack = () => {
    router.dismissTo("/signup");
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.screenContent}>
            <OnboardingProgress step={1} label="Verify email" />

            <View style={styles.illustration}>
              <View style={styles.iconContainer}>
                <MailCheck size={46} color={Colors.primary} />
              </View>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>Check your inbox</Text>

              <Text style={styles.subtitle}>
                Enter the 6-digit verification code for your email address.
              </Text>

              <Text selectable style={styles.emailText}>
                {email || "No email provided"}
              </Text>
            </View>

            <View style={styles.form}>
              <VerificationCodeInput
                value={code}
                onChange={(value) => {
                  setCode(value);
                  setCodeError("");
                }}
                error={codeError}
              />

              <Button title="Verify email" onPress={handleVerify} />
            </View>

            <View style={styles.resendSection}>
              <Text style={styles.resendDescription}>
                Didn't receive a code?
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
                    ? `Resend code in ${countdown}s`
                    : "Resend code"}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              style={styles.backLink}
            >
              <ArrowLeft size={18} color={Colors.primary} />

              <Text style={styles.linkText}>Back to sign up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  keyboardContainer: {
    flex: 1,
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
    paddingVertical: Spacing.lg,
  },

  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: Radius.xxl,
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
    textAlign: "center",
    lineHeight: 22,
  },

  emailText: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
    maxWidth: "100%",
  },

  form: {
    gap: Spacing.lg,
  },

  resendSection: {
    alignItems: "center",
    gap: Spacing.xxs,
  },

  resendDescription: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  resendButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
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

  backLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    minHeight: 44,
  },
});
