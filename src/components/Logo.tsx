import {
    Image,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

import { Colors } from "../constants/colors";
import { Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type LogoProps = {
  size?: "small" | "medium" | "large";
  showTagline?: boolean;
  tagline?: string;
  style?: StyleProp<ViewStyle>;
};

const logoSizes = {
  small: {
    width: 140,
    height: 90,
    marginBottom: -30,
  },

  medium: {
    width: 240,
    height: 160,
    marginBottom: -60,
  },

  large: {
    width: 320,
    height: 250,
    marginBottom: -95,
  },
};

export default function Logo({
  size = "medium",
  showTagline = false,
  tagline = "Grow your small business.",
  style,
}: LogoProps) {
  return (
    <View style={[styles.container, style]}>
      <Image
        source={require("../../assets/images/logo.png")}
        style={[styles.logo, logoSizes[size]]}
        resizeMode="contain"
        accessibilityLabel="Sprout logo"
      />

      {showTagline && <Text style={styles.tagline}>{tagline}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    maxWidth: "100%",
  },

  tagline: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
    textAlign: "center",
    paddingHorizontal: Spacing.md,
  },
});
