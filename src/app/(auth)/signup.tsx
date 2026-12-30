import { useRef, useState } from "react";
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

import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { CheckCircle2, Circle, Lock, Mail } from "lucide-react-native";

import Button from "../../components/Button";
import GoogleIcon from "../../components/GoogleIcon";
import Input from "../../components/Input";
import Logo from "../../components/Logo";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

import { signUp } from "../../services/authService";

import {
  getPasswordRequirements,
  isValidEmail,
  isValidPassword,
} from "../../utils/authValidation";

export default function SignupScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  const requirements = getPasswordRequirements(password);

  const validateForm = () => {
    let isValid = true;

    setEmailError("");
    setPasswordError("");

    if (!email.trim()) {
      setEmailError("Email address is required.");
      isValid = false;
    } else if (!isValidEmail(email)) {
      setEmailError("Please enter a valid email address.");
      isValid = false;
    }

    if (!password) {
      setPasswordError("Password is required.");
      isValid = false;
    } else if (!isValidPassword(password)) {
      setPasswordError("Please meet all password requirements.");
      isValid = false;
    }

    return isValid;
  };

  const handleSignup = async () => {
    if (submitting.current || !validateForm()) return;

    Keyboard.dismiss();

    const cleanEmail = email.trim().toLowerCase();

    submitting.current = true;
    setLoading(true);

    try {
      const { data, error } = await signUp(cleanEmail, password);

      if (error) {
        Alert.alert("Unable to create account", error.message);
        return;
      }

      if (!data.user) {
        Alert.alert("Registration unsuccessful", "Please try again.");
        return;
      }

      setPassword("");

      if (data.session) {
        Alert.alert(
          "Email confirmation required",
          "Email confirmation must be enabled before continuing.",
        );
        return;
      }

      router.push({
        pathname: "/verify-email",
        params: {
          email: cleanEmail,
        },
      });
    } catch {
      Alert.alert(
        "Connection error",
        "Please check your internet connection and try again.",
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    Alert.alert(
      "Coming soon",
      "Google authentication will be available in a future update.",
    );
  };

  const handleTerms = () => {
    Alert.alert(
      "Terms of Service",
      "The Terms of Service will be available before release.",
    );
  };

  const handlePrivacy = () => {
    Alert.alert(
      "Privacy Policy",
      "The Privacy Policy will be available before release.",
    );
  };

  const handleLogin = () => {
    if (!submitting.current) {
      router.dismissTo("/login");
    }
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
            <View style={styles.logoContainer}>
              <Logo size="medium" />
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>Let's grow your shop</Text>

              <Text style={styles.subtitle}>
                Create your Sprout account and start growing your campus
                business.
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
                editable={!loading}
                error={emailError}
                icon={<Mail size={20} color={Colors.textSecondary} />}
              />

              <Input
                label="Password"
                placeholder="Create a password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError("");
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                editable={!loading}
                error={passwordError}
                icon={<Lock size={20} color={Colors.textSecondary} />}
              />

              <View style={styles.requirements}>
                {requirements.map((requirement) => (
                  <View key={requirement.label} style={styles.requirementRow}>
                    {requirement.met ? (
                      <CheckCircle2 size={16} color={Colors.success} />
                    ) : (
                      <Circle size={16} color={Colors.textMuted} />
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

              <Button
                title="Create account"
                onPress={handleSignup}
                loading={loading}
                disabled={loading}
              />
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />

              <Text style={styles.dividerText}>or continue with</Text>

              <View style={styles.divider} />
            </View>

            <Button
              title="Continue with Google"
              variant="outline"
              icon={<GoogleIcon />}
              onPress={handleGoogleSignup}
              disabled={loading}
            />

            <Text style={styles.termsText}>
              By creating an account, you agree to our{" "}
              <Text
                style={styles.termsLink}
                onPress={handleTerms}
                accessibilityRole="link"
              >
                Terms of Service
              </Text>{" "}
              and{" "}
              <Text
                style={styles.termsLink}
                onPress={handlePrivacy}
                accessibilityRole="link"
              >
                Privacy Policy
              </Text>
              .
            </Text>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account?</Text>

              <Pressable
                onPress={handleLogin}
                disabled={loading}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={styles.linkText}>Sign in</Text>
              </Pressable>
            </View>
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
    gap: Spacing.lg,
  },

  logoContainer: {
    alignItems: "center",
  },

  heading: {
    gap: Spacing.xs,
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

  requirements: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xxs,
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

  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  divider: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },

  dividerText: {
    fontSize: Typography.size.sm,
    color: Colors.textMuted,
  },

  termsText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },

  termsLink: {
    color: Colors.primary,
    fontWeight: Typography.weight.medium,
  },

  loginContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xxs,
  },

  loginText: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  linkText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },
});
