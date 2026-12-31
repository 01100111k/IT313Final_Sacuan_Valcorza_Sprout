import type { ReactNode } from "react";

import {
    StyleSheet,
    Switch,
    type StyleProp,
    type ViewStyle,
} from "react-native";

import SettingsRow from "@/components/SettingsRow";

import { Colors } from "@/constants/colors";

// Settings toggle properties.

type SettingsToggleProps = {
  title: string;

  description?: string;

  icon?: ReactNode;

  value: boolean;

  onValueChange: (value: boolean) => void;

  disabled?: boolean;

  showDivider?: boolean;

  style?: StyleProp<ViewStyle>;
};

// Reusable Settings toggle.

export default function SettingsToggle({
  title,
  description,
  icon,
  value,
  onValueChange,
  disabled = false,
  showDivider = false,
  style,
}: SettingsToggleProps) {
  // Handle switch changes.

  const handleValueChange = (nextValue: boolean) => {
    if (disabled) {
      return;
    }

    onValueChange(nextValue);
  };

  return (
    <SettingsRow
      title={title}
      description={description}
      icon={icon}
      disabled={disabled}
      showChevron={false}
      showDivider={showDivider}
      style={style}
      rightContent={
        <Switch
          value={value}
          onValueChange={handleValueChange}
          disabled={disabled}
          trackColor={{
            false: Colors.disabled,

            true: Colors.primary,
          }}
          thumbColor={Colors.white}
          ios_backgroundColor={Colors.disabled}
          accessibilityLabel={title}
          accessibilityHint={description}
          accessibilityRole="switch"
          accessibilityState={{
            checked: value,

            disabled,
          }}
          style={styles.switch}
        />
      }
    />
  );
}

// Component styles.

const styles = StyleSheet.create({
  switch: {
    flexShrink: 0,
  },
});
