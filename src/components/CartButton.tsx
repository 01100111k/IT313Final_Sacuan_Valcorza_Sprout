import { Pressable, StyleSheet, Text, View } from "react-native";

import { ShoppingCart } from "lucide-react-native";

import { Colors } from "../constants/colors";
import { Radius } from "../constants/spacing";
import { Typography } from "../constants/typography";

type CartButtonProps = {
  itemCount: number;
  onPress: () => void;
};

export default function CartButton({ itemCount, onPress }: CartButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open cart, ${itemCount} items`}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <ShoppingCart size={24} color={Colors.white} />

      {itemCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {itemCount > 99 ? "99+" : itemCount}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.brown,
    borderWidth: 2,
    borderColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  badgeText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
  },

  pressed: {
    opacity: 0.8,
  },
});
