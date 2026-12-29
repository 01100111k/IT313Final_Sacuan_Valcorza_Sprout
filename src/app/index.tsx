import { Image, StyleSheet, Text, View } from "react-native";

import { Colors } from "../constants/colors";

export default function Index() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Image
          source={require("../../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <Text style={styles.tagline}>Grow your small business.</Text>

        <Text style={styles.description}>Your campus business companion.</Text>
      </View>

      <Text style={styles.version}>Version 1.0.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  content: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateY: -45 }],
  },

  logo: {
    width: "100%",
    height: 250,
    marginBottom: -95,
  },

  tagline: {
    fontSize: 20,
    fontWeight: "600",
    color: Colors.darkGreen,
    textAlign: "center",
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    color: Colors.primary,
    textAlign: "center",
  },

  version: {
    position: "absolute",
    bottom: 40,
    fontSize: 12,
    color: Colors.brown,
  },
});
