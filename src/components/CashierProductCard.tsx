import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Plus } from "lucide-react-native";

import ProductAvatar from "@/components/ProductAvatar";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import { Product } from "@/types/product";

import { formatCurrency } from "@/utils/formatCurrency";

import { memo, useState } from "react";

type CashierProductCardProps = {
  product: Product;
  quantity?: number;
  onAdd: (productId: string) => void;
};

function CashierProductCard({
  product,
  quantity = 0,
  onAdd,
}: CashierProductCardProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const remainingStock = Math.max(0, product.stock - quantity);

  const outOfStock = product.stock <= 0;

  const lowStock = !outOfStock && product.stock <= product.threshold;

  const cannotAdd = remainingStock <= 0;

  const showImage = !!product.imageUri && product.imageUri !== failedUri;

  const imageBackground =
    product.category === "Food"
      ? Colors.foodBackground
      : product.category === "Drinks"
        ? Colors.drinksBackground
        : Colors.itemBackground;

  return (
    <View style={styles.container}>
      <View
        style={[styles.imageContainer, { backgroundColor: imageBackground }]}
      >
        {showImage ? (
          <Image
            source={{ uri: product.imageUri! }}
            style={styles.productImage}
            resizeMode="cover"
            onError={() => setFailedUri(product.imageUri)}
          />
        ) : (
          <ProductAvatar
            name={product.name}
            category={product.category}
            size={72}
          />
        )}

        {quantity > 0 && (
          <View style={styles.quantityBadge}>
            <Text style={styles.quantityText}>{quantity}</Text>
          </View>
        )}
      </View>

      <View style={styles.details}>
        <Text style={styles.productName}>{product.name}</Text>

        <Text
          style={[
            styles.stockText,
            lowStock && styles.lowStockText,
            outOfStock && styles.outOfStockText,
          ]}
        >
          {outOfStock ? "Out of stock" : `${product.stock} in stock`}
        </Text>

        <View style={styles.bottomRow}>
          <Text style={styles.price}>
            {formatCurrency(product.sellingPrice)}
          </Text>

          <Pressable
            onPress={() => onAdd(product.id)}
            disabled={cannotAdd}
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
            accessibilityState={{
              disabled: cannotAdd,
            }}
            style={({ pressed }) => [
              styles.addButton,
              cannotAdd && styles.disabledButton,
              pressed && styles.pressed,
            ]}
          >
            <Plus size={20} color={Colors.white} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// Redraw a card only when its own product or quantity changes.

export default memo(CashierProductCard);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.xs,
    gap: Spacing.sm,
  },

  imageContainer: {
    width: "100%",
    aspectRatio: 1.5,
    minHeight: 90,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  productImage: {
    width: "100%",
    height: "100%",
  },

  quantityBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 26,
    minHeight: 26,
    paddingHorizontal: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  quantityText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
  },

  details: {
    flex: 1,
    gap: Spacing.xxs,
    paddingHorizontal: Spacing.xxs,
    paddingBottom: Spacing.xxs,
  },

  productName: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  stockText: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  lowStockText: {
    color: Colors.warning,
    fontWeight: Typography.weight.medium,
  },

  outOfStockText: {
    color: Colors.error,
    fontWeight: Typography.weight.medium,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xxs,
    marginTop: "auto",
    paddingTop: Spacing.xs,
  },

  price: {
    flexShrink: 1,
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  addButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  disabledButton: {
    backgroundColor: Colors.disabled,
  },

  pressed: {
    opacity: 0.8,
  },
});
