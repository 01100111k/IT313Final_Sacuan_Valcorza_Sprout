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
import { Lock, Mail } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/Button";
import GoogleIcon from "../../components/GoogleIcon";
import Input from "../../components/Input";
import Logo from "../../components/Logo";

import { Colors } from "../../constants/colors";
import { Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

import { signIn } from "../../services/authService";
import { isValidEmail } from "../../utils/authValidation";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loginError, setLoginError] = useState("");

  const [loading, setLoading] = useState(false);

  const busyRef = useRef(false);

  const validateForm = () => {
    let isValid = true;

    setEmailError("");
    setPasswordError("");
    setLoginError("");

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
    }

    return isValid;
  };

  const handleLogin = async () => {
    if (busyRef.current) return;

    if (!validateForm()) return;

    Keyboard.dismiss();

    busyRef.current = true;
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();

      const { data, error } = await signIn(cleanEmail, password);

      if (error) {
        if (error.code === "invalid_credentials") {
          setLoginError("Incorrect email address or password.");
        } else if (error.code === "email_not_confirmed") {
          setLoginError("Please verify your email address before signing in.");
        } else if (error.status === 429) {
          setLoginError("Too many attempts. Please try again later.");
        } else {
          setLoginError("Unable to sign in. Please try again.");
        }

        return;
      }

      if (!data.user || !data.session) {
        setLoginError("Unable to establish your session. Please try again.");
        return;
      }

      setPassword("");

      router.replace("/");
    } catch {
      setLoginError(
        "Unable to connect. Please check your internet connection.",
      );
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (busyRef.current) return;

    Alert.alert(
      "Coming soon",
      "Google sign-in will be connected during authentication setup.",
    );
  };

  const handleForgotPassword = () => {
    if (busyRef.current) return;

    Alert.alert("Coming soon", "Password recovery is not yet connected.");
  };

  const handleSignup = () => {
    if (busyRef.current) return;

    router.push("/signup");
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
              <Text style={styles.title}>Welcome back</Text>

              <Text style={styles.subtitle}>
                Sign in to continue growing your business.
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
                  setLoginError("");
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
                placeholder="Enter your password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError("");
                  setLoginError("");
                }}
                isPassword
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                editable={!loading}
                error={passwordError}
                icon={<Lock size={20} color={Colors.textSecondary} />}
              />

              {loginError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorMessage}>{loginError}</Text>
                </View>
              ) : null}

              <Pressable
                onPress={handleForgotPassword}
                disabled={loading}
                accessibilityRole="button"
                accessibilityState={{ disabled: loading }}
                style={styles.forgotButton}
                hitSlop={8}
              >
                <Text style={[styles.linkText, loading && styles.disabledText]}>
                  Forgot password?
                </Text>
              </Pressable>

              <Button
                title="Sign in"
                onPress={handleLogin}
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
              onPress={handleGoogleLogin}
              disabled={loading}
            />

            <View style={styles.signupContainer}>
              <Text style={styles.signupText}>Don't have an account?</Text>

              <Pressable
                onPress={handleSignup}
                disabled={loading}
                accessibilityRole="button"
                accessibilityState={{ disabled: loading }}
                hitSlop={8}
              >
                <Text style={[styles.linkText, loading && styles.disabledText]}>
                  Sign up
                </Text>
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
    gap: Spacing.xl,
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
    lineHeight: 21,
  },

  form: {
    gap: Spacing.md,
  },

  forgotButton: {
    alignSelf: "flex-end",
    paddingVertical: Spacing.xxs,
  },

  linkText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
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

  signupContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xxs,
  },

  signupText: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  errorCard: {
    backgroundColor: Colors.errorLight,
    borderRadius: 12,
    padding: Spacing.md,
  },

  errorMessage: {
    fontSize: Typography.size.sm,
    color: Colors.error,
    lineHeight: 20,
  },

  disabledText: {
    color: Colors.textMuted,
  },
});
