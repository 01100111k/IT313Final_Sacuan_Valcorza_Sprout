import { UserRound } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { Colors } from "../constants/colors";
import { Typography } from "../constants/typography";
import { getInitials } from "../utils/getInitials";

type ProfileAvatarProps = {
  name: string;
  size?: number;
};

export default function ProfileAvatar({ name, size = 56 }: ProfileAvatarProps) {
  const cleanName = name.trim();

  return (
    <View
      accessible
      accessibilityLabel={
        cleanName ? `${cleanName}'s profile avatar` : "Default profile avatar"
      }
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      {cleanName ? (
        <Text
          style={[
            styles.initials,
            {
              fontSize: size * 0.34,
            },
          ]}
        >
          {getInitials(cleanName)}
        </Text>
      ) : (
        <UserRound size={size * 0.45} color={Colors.white} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  initials: {
    color: Colors.white,
    fontWeight: Typography.weight.bold,
    textAlign: "center",
  },
});
