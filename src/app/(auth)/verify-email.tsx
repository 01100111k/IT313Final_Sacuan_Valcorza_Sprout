import { useEffect, useRef, useState } from "react";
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

import { resendVerification, verifyEmail } from "../../services/authService";

const RESEND_COOLDOWN = 60;

export default function VerifyEmailScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    email?: string;
  }>();

  const email =
    typeof params.email === "string" ? params.email.trim().toLowerCase() : "";

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const busyRef = useRef(false);

  const isBusy = verifying || resending;

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (busyRef.current) return;

    setCodeError("");

    if (!email) {
      setCodeError("Email address is missing. Please sign up again.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setCodeError("Please enter the complete 6-digit code.");
      return;
    }

    Keyboard.dismiss();

    busyRef.current = true;
    setVerifying(true);

    try {
      const { data, error } = await verifyEmail(email, code);

      if (error) {
        if (error.code === "otp_expired") {
          setCodeError(
            "The verification code is invalid or expired. Please request a new code.",
          );
        } else if (error.status === 429) {
          setCodeError("Too many attempts. Please try again later.");
        } else {
          setCodeError(error.message);
        }

        return;
      }

      if (!data.user || !data.session) {
        setCodeError(
          "Unable to establish your session. Please try signing in.",
        );
        return;
      }

      setCode("");

      router.replace({
        pathname: "/setup-name",
        params: {
          email: data.user.email ?? email,
        },
      });
    } catch {
      setCodeError(
        "Unable to verify your email. Please check your internet connection.",
      );
    } finally {
      busyRef.current = false;
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (busyRef.current || countdown > 0 || !email) return;

    busyRef.current = true;
    setResending(true);
    setCodeError("");

    try {
      const { error } = await resendVerification(email);

      if (error) {
        if (error.status === 429) {
          setCountdown(RESEND_COOLDOWN);

          Alert.alert(
            "Please wait",
            "Too many email requests. Please try again later.",
          );
        } else {
          Alert.alert("Unable to resend code", error.message);
        }

        return;
      }

      setCode("");
      setCountdown(RESEND_COOLDOWN);

      Alert.alert(
        "Verification email sent",
        "Please check your inbox for your verification code.",
      );
    } catch {
      Alert.alert(
        "Connection error",
        "Please check your internet connection and try again.",
      );
    } finally {
      busyRef.current = false;
      setResending(false);
    }
  };

  const handleBack = () => {
    if (busyRef.current) return;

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
                  if (busyRef.current) return;

                  setCode(value);
                  setCodeError("");
                }}
                error={codeError}
              />

              <Button
                title="Verify email"
                onPress={handleVerify}
                loading={verifying}
                disabled={isBusy || !email}
              />
            </View>

            <View style={styles.resendSection}>
              <Text style={styles.resendDescription}>
                Didn't receive a code?
              </Text>

              <Pressable
                onPress={handleResend}
                disabled={countdown > 0 || !email || isBusy}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: countdown > 0 || !email || isBusy,
                }}
                style={styles.resendButton}
              >
                <Text
                  style={[
                    styles.linkText,
                    (countdown > 0 || !email || isBusy) && styles.disabledText,
                  ]}
                >
                  {resending
                    ? "Sending code..."
                    : countdown > 0
                      ? `Resend code in ${countdown}s`
                      : "Resend code"}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleBack}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityState={{ disabled: isBusy }}
              style={styles.backLink}
            >
              <ArrowLeft
                size={18}
                color={isBusy ? Colors.textMuted : Colors.primary}
              />

              <Text style={[styles.linkText, isBusy && styles.disabledText]}>
                Back to sign up
              </Text>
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
