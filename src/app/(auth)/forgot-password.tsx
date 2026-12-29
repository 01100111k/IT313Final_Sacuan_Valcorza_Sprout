import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { ArrowLeft, KeyRound, Mail, ShieldCheck } from "lucide-react-native";

import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

export default function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  const handleBack = () => {
    router.dismissTo("/login");
  };

  const handleResetPassword = () => {
    const cleanEmail = email.trim();

    setEmailError("");

    if (!cleanEmail) {
      setEmailError("Email address is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    // Temporary UI navigation.
    // Supabase password recovery will be connected later.

    router.push({
      pathname: "/reset-email-sent",
      params: {
        email: cleanEmail,
      },
    });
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
            <View style={styles.illustration}>
              <View style={styles.iconContainer}>
                <KeyRound size={42} color={Colors.primary} />
              </View>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>Forgot your password?</Text>

              <Text style={styles.subtitle}>
                No worries! Enter the email address associated with your account
                and we'll send you instructions to reset your password.
              </Text>
            </View>

            <View style={styles.form}>
              <Input
                label="Email address"
                placeholder="you@example.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setEmailError("");
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                error={emailError}
                icon={<Mail size={20} color={Colors.textSecondary} />}
              />

              <Button
                title="Send reset instructions"
                onPress={handleResetPassword}
              />
            </View>

            <Card style={styles.securityCard}>
              <View style={styles.securityContent}>
                <ShieldCheck size={24} color={Colors.primary} />

                <View style={styles.securityTextContainer}>
                  <Text style={styles.securityTitle}>Your account is safe</Text>

                  <Text style={styles.securityDescription}>
                    We'll never ask you to share your password. Reset
                    instructions will be sent securely to your email.
                  </Text>
                </View>
              </View>
            </Card>

            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              style={styles.backLink}
            >
              <ArrowLeft size={18} color={Colors.primary} />

              <Text style={styles.linkText}>Back to sign in</Text>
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
    paddingVertical: Spacing.sm,
  },

  iconContainer: {
    width: 88,
    height: 88,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    gap: Spacing.sm,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: 22,
  },

  form: {
    gap: Spacing.lg,
  },

  securityCard: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryLight,
  },

  securityContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },

  securityTextContainer: {
    flex: 1,
    gap: Spacing.xxs,
  },

  securityTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  securityDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  backLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    minHeight: 44,
  },

  linkText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },
});
