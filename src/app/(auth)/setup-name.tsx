import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { ArrowRight, UserRound } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import OnboardingProgress from "../../components/OnboardingProgress";
import ProfileAvatar from "../../components/ProfileAvatar";

import { useAuthContext } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

import { Colors } from "../../constants/colors";
import { Radius, Spacing } from "../../constants/spacing";
import { Typography } from "../../constants/typography";

export default function SetupNameScreen() {
  const router = useRouter();
  const { userId } = useAuthContext();
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");

  const busyRef = useRef(false);

  const cleanName = name.trim().replace(/\s+/g, " ");

  const checkSession = async () => {
    if (busyRef.current) return;

    busyRef.current = true;

    setLoading(true);
    setSessionError("");
    setEmail("");
    setVerifiedUserId(null);
    setName("");

    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        setSessionError(
          "Unable to verify your session. Please retry or sign in again.",
        );
        return;
      }

      if (!user.email_confirmed_at || !user.email) {
        setSessionError("Please verify your email first.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("name, onboarding_completed")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        setSessionError("Unable to load your seller profile.");
        return;
      }

      if (profile.onboarding_completed) {
        router.replace("/");
        return;
      }

      setVerifiedUserId(user.id);
      setEmail(user.email);
    } catch {
      setSessionError(
        "Unable to connect. Please check your internet connection.",
      );
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkSession();
  }, []);

  useEffect(() => {
    if (verifiedUserId && userId !== verifiedUserId) {
      setName("");
      router.replace("/");
    }
  }, [userId, verifiedUserId, router]);

  const handleContinue = () => {
    if (
      loading ||
      sessionError ||
      !email ||
      !verifiedUserId ||
      userId !== verifiedUserId
    )
      return;

    setNameError("");

    if (!cleanName) {
      setNameError("Please enter your name.");
      return;
    }

    if (cleanName.length < 2) {
      setNameError("Please enter at least 2 characters.");
      return;
    }

    if (cleanName.length > 50) {
      setNameError("Your name must not exceed 50 characters.");
      return;
    }

    if (!/\p{L}/u.test(cleanName)) {
      setNameError("Please enter a valid name.");
      return;
    }

    Keyboard.dismiss();

    router.push({
      pathname: "/setup-notifications",
      params: {
        expectedUserId: verifiedUserId,
        name: cleanName,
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
            <OnboardingProgress step={2} label="Set up profile" />

            <View style={styles.illustration}>
              <View style={styles.iconContainer}>
                <UserRound size={46} color={Colors.primary} />
              </View>
            </View>

            <View style={styles.heading}>
              <Text style={styles.title}>What should we call you?</Text>

              <Text style={styles.subtitle}>
                Let's personalize your Sprout experience. You can always change
                this later.
              </Text>
            </View>

            {sessionError ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorTitle}>Unable to continue</Text>

                <Text style={styles.errorMessage}>{sessionError}</Text>

                <Button
                  title="Try again"
                  variant="outline"
                  onPress={() => {
                    void checkSession();
                  }}
                  disabled={loading}
                />

                <Button
                  title="Back to sign in"
                  variant="text"
                  onPress={() => router.replace("/login")}
                  disabled={loading}
                />
              </View>
            ) : null}

            <Input
              label="Your name"
              placeholder="Enter your name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setNameError("");
              }}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              maxLength={50}
              editable={
                !loading &&
                !sessionError &&
                Boolean(verifiedUserId) &&
                userId === verifiedUserId
              }
              error={nameError}
              icon={<UserRound size={20} color={Colors.textSecondary} />}
            />

            <Card style={styles.previewCard}>
              <Text style={styles.previewLabel}>PROFILE PREVIEW</Text>

              <View style={styles.profileRow}>
                <ProfileAvatar name={cleanName} size={64} />

                <View style={styles.profileDetails}>
                  <Text style={styles.profileName}>
                    {cleanName || "Your name"}
                  </Text>

                  <Text style={styles.profileRole}>Sprout seller</Text>
                </View>
              </View>
            </Card>

            <Button
              title={loading ? "Checking session..." : "Continue"}
              onPress={handleContinue}
              loading={loading}
              disabled={
                loading ||
                Boolean(sessionError) ||
                !email ||
                !verifiedUserId ||
                userId !== verifiedUserId
              }
              icon={<ArrowRight size={20} color={Colors.white} />}
            />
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

  previewCard: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primaryLight,
  },

  previewLabel: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: Colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: Spacing.md,
  },

  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },

  profileDetails: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  profileName: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  profileRole: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  errorCard: {
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  errorTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,
    color: Colors.error,
    lineHeight: 20,
  },
});
