import { Eye, EyeOff } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextInputProps,
} from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Sizes, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  icon?: ReactNode;
  isPassword?: boolean;
  helperText?: string;
};

export default function Input({
  label,
  error,
  icon,
  isPassword = false,
  helperText,
  editable = true,
  style,
  onFocus,
  onBlur,
  secureTextEntry,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          isFocused && styles.focused,
          !editable && styles.disabled,
          error && styles.errorBorder,
        ]}
      >
        {icon && <View style={styles.icon}>{icon}</View>}

        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          style={[styles.input, style]}
          placeholderTextColor={Colors.placeholder}
          editable={editable}
          secureTextEntry={isPassword ? !showPassword : secureTextEntry}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
        />

        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              showPassword ? "Hide password" : "Show password"
            }
            disabled={!editable}
            onPress={() => setShowPassword((previous) => !previous)}
            style={styles.passwordToggle}
            hitSlop={8}
          >
            {showPassword ? (
              <EyeOff size={20} color={Colors.textSecondary} />
            ) : (
              <Eye size={20} color={Colors.textSecondary} />
            )}
          </Pressable>
        )}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: Spacing.xs,
  },

  label: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.text,
  },

  inputContainer: {
    minHeight: Sizes.inputHeight,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },

  input: {
    flex: 1,
    minHeight: Sizes.inputHeight - 2,
    fontSize: Typography.size.md,
    color: Colors.text,
    paddingVertical: Spacing.sm,
  },

  icon: {
    alignItems: "center",
    justifyContent: "center",
  },

  passwordToggle: {
    minWidth: 32,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  focused: {
    borderColor: Colors.primary,
  },

  disabled: {
    backgroundColor: Colors.surface,
    opacity: 0.7,
  },

  errorBorder: {
    borderColor: Colors.error,
  },

  errorText: {
    fontSize: Typography.size.sm,
    color: Colors.error,
  },

  helperText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },
});
