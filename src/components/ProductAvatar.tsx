import { useState } from "react";
import {
    Image,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from "react-native";

import { Colors } from "../constants/colors";
import { Radius, Sizes } from "../constants/spacing";
import { Typography } from "../constants/typography";
import { getInitials } from "../utils/getInitials";

type ProductAvatarProps = {
  name: string;
  category?: string;
  imageUri?: string | null;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

function getCategoryColors(category?: string) {
  switch (category?.trim().toLowerCase()) {
    case "food":
    case "foods":
      return {
        background: Colors.foodBackground,
        text: Colors.foodText,
      };

    case "drink":
    case "drinks":
    case "beverages":
      return {
        background: Colors.drinksBackground,
        text: Colors.drinksText,
      };

    case "item":
    case "items":
      return {
        background: Colors.itemBackground,
        text: Colors.itemText,
      };

    default:
      return {
        background: Colors.surface,
        text: Colors.darkGreen,
      };
  }
}

export default function ProductAvatar({
  name,
  category,
  imageUri,
  size = Sizes.productAvatar,
  style,
}: ProductAvatarProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const categoryColors = getCategoryColors(category);

  const initials = getInitials(name);

  const uri = imageUri?.trim();

  const hasImage = Boolean(uri && failedUri !== uri);

  return (
    <View
      accessible
      accessibilityLabel={`${name || "Product"} thumbnail`}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: categoryColors.background,
        },
        style,
      ]}
    >
      {hasImage && uri ? (
        <Image
          key={uri}
          source={{ uri }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            {
              color: categoryColors.text,
              fontSize: size * 0.32,
            },
          ]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  initials: {
    fontWeight: Typography.weight.bold,
    textAlign: "center",
  },
});
