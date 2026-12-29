import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Logo from "../components/Logo";

import { Colors } from "../constants/colors";
import { Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

export default function SplashScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const opacity = useRef(new Animated.Value(0)).current;

  const logoSize = width < 360 ? "medium" : "large";

  useEffect(() => {
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (!active) return;

        if (reduceMotion) {
          opacity.setValue(1);
        } else {
          Animated.timing(opacity, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }).start();
        }
      })
      .catch(() => {
        if (active) opacity.setValue(1);
      });

    const timer = setTimeout(() => {
      router.replace("/login");
    }, 2000);

    return () => {
      active = false;
      clearTimeout(timer);
      opacity.stopAnimation();
    };
  }, [opacity, router]);

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={[styles.content, { opacity }]}>
        <Logo size={logoSize} showTagline tagline="Grow your small business." />

        <Text style={styles.description}>Your campus business companion.</Text>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.version}>Version 1.0.0</Text>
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
    gap: Spacing.xs,
  },

  description: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  footer: {
    alignItems: "center",
    paddingBottom: Spacing.xl,
  },

  version: {
    fontSize: Typography.size.sm,
    color: Colors.brown,
    textAlign: "center",
  },
});
