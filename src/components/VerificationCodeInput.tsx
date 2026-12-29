import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type VerificationCodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

const CODE_LENGTH = 6;

export default function VerificationCodeInput({
  value,
  onChange,
  error,
}: VerificationCodeInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (text: string) => {
    const cleanCode = text.replace(/[^0-9]/g, "").slice(0, CODE_LENGTH);

    onChange(cleanCode);
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <View
          style={styles.boxContainer}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {Array.from({
            length: CODE_LENGTH,
          }).map((_, index) => {
            const digit = value[index] || "";

            const active =
              isFocused && index === Math.min(value.length, CODE_LENGTH - 1);

            return (
              <View
                key={index}
                style={[
                  styles.digitBox,
                  !!digit && styles.filledBox,
                  active && styles.activeBox,
                  !!error && styles.errorBox,
                ]}
              >
                <Text style={styles.digitText}>{digit || "–"}</Text>
              </View>
            );
          })}
        </View>

        <TextInput
          value={value}
          onChangeText={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={CODE_LENGTH}
          caretHidden
          selectionColor="transparent"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Six-digit verification code"
          style={styles.hiddenInput}
        />
      </View>

      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },

  inputContainer: {
    position: "relative",
  },

  boxContainer: {
    flexDirection: "row",
    gap: Spacing.xs,
  },

  digitBox: {
    flex: 1,
    minWidth: 0,
    height: 56,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  filledBox: {
    backgroundColor: Colors.primaryLight,
  },

  activeBox: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },

  errorBox: {
    borderColor: Colors.error,
  },

  digitText: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  hiddenInput: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    color: "transparent",
    backgroundColor: "transparent",
    opacity: 0.02,
    fontSize: 16,
    zIndex: 1,
    padding: 0,
  },

  errorText: {
    fontSize: Typography.size.sm,
    color: Colors.error,
    textAlign: "center",
  },
});
