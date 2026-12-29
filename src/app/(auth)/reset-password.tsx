import { useState } from "react";
import {
    Alert,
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

import {
    ArrowLeft,
    CheckCircle2,
    Circle,
    Lock,
    LockKeyhole,
} from "lucide-react-native";

import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordError, setPasswordError] = useState("");

  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const requirements = [
    {
      label: "At least 8 characters",
      met: password.length >= 8,
    },
    {
      label: "One uppercase letter",
      met: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      met: /[a-z]/.test(password),
    },
    {
      label: "One number",
      met: /[0-9]/.test(password),
    },
  ];

  const allRequirementsMet = requirements.every(
    (requirement) => requirement.met,
  );

  const handleResetPassword = () => {
    let isValid = true;

    setPasswordError("");
    setConfirmPasswordError("");

    if (!password) {
      setPasswordError("New password is required.");
      isValid = false;
    } else if (!allRequirementsMet) {
      setPasswordError("Please meet all password requirements.");
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmPasswordError("Please confirm your password.");
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match.");
      isValid = false;
    }

    if (!isValid) return;

    // Temporary UI simulation only.
    // Actual password updates require a verified
    // Supabase password recovery session.

    Alert.alert(
      "Validation successful",
      "This is a UI test. No account password was changed.",
      [
        {
          text: "Back to sign in",
          onPress: () => {
            setPassword("");
            setConfirmPassword("");
            router.dismissTo("/login");
          },
        },
      ],
      { cancelable: false },
    );
  };

  const handleBackToLogin = () => {
    router.dismissTo("/login");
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
                <LockKeyhole size={42} color={Colors.primary} />
              </View>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>Create a new password</Text>

              <Text style={styles.subtitle}>
                Choose a strong password to keep your Sprout account secure.
              </Text>
            </View>

            <View style={styles.form}>
              <Input
                label="New password"
                placeholder="Enter new password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError("");
                  setConfirmPasswordError("");
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                error={passwordError}
                icon={<Lock size={20} color={Colors.textSecondary} />}
              />

              <Input
                label="Confirm password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setConfirmPasswordError("");
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                error={confirmPasswordError}
                icon={<Lock size={20} color={Colors.textSecondary} />}
              />
            </View>

            <Card style={styles.requirementsCard}>
              <Text style={styles.requirementsTitle}>
                Password requirements
              </Text>

              <View style={styles.requirementsList}>
                {requirements.map((requirement) => (
                  <View key={requirement.label} style={styles.requirementRow}>
                    {requirement.met ? (
                      <CheckCircle2 size={18} color={Colors.success} />
                    ) : (
                      <Circle size={18} color={Colors.textMuted} />
                    )}

                    <Text
                      style={[
                        styles.requirementText,
                        requirement.met && styles.requirementMet,
                      ]}
                    >
                      {requirement.label}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

            <Button title="Reset password" onPress={handleResetPassword} />

            <Pressable
              onPress={handleBackToLogin}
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
    gap: Spacing.md,
  },

  requirementsCard: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryLight,
  },

  requirementsTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    marginBottom: Spacing.sm,
  },

  requirementsList: {
    gap: Spacing.xs,
  },

  requirementRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },

  requirementText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  requirementMet: {
    color: Colors.success,
    fontWeight: Typography.weight.medium,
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
