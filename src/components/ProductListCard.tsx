import { Pressable, StyleSheet, Text, View } from "react-native";

import { EllipsisVertical } from "lucide-react-native";

import ProductAvatar from "@/components/ProductAvatar";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import { Product } from "@/types/product";

import { formatCurrency } from "@/utils/formatCurrency";

type ProductListCardProps = {
  product: Product;
  onManage: () => void;
};

export default function ProductListCard({
  product,
  onManage,
}: ProductListCardProps) {
  const outOfStock = product.stock <= 0;

  const lowStock = !outOfStock && product.stock <= product.threshold;

  const stockColor = outOfStock
    ? Colors.error
    : lowStock
      ? Colors.warning
      : Colors.primary;

  const stockBackground = outOfStock
    ? Colors.errorLight
    : lowStock
      ? Colors.warningLight
      : Colors.primaryLight;

  const stockLabel = outOfStock
    ? "Out of stock"
    : lowStock
      ? `Low stock · ${product.stock} left`
      : `${product.stock} in stock`;

  return (
    <View style={styles.card}>
      <View style={styles.mainRow}>
        <ProductAvatar
          name={product.name}
          category={product.category}
          imageUri={product.imageUri}
          size={64}
        />

        <View style={styles.details}>
          <Text style={styles.productName}>{product.name}</Text>

          <Text style={styles.category}>{product.category}</Text>

          <Text style={styles.price}>
            {formatCurrency(product.sellingPrice)}
          </Text>
        </View>

        <Pressable
          onPress={onManage}
          accessibilityRole="button"
          accessibilityLabel={`Manage ${product.name}`}
          style={({ pressed }) => [
            styles.manageButton,
            pressed && styles.pressed,
          ]}
        >
          <EllipsisVertical size={22} color={Colors.primary} />
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.cost}>
          Unit cost: {formatCurrency(product.unitCost)}
        </Text>

        <View
          style={[
            styles.stockBadge,
            {
              backgroundColor: stockBackground,
            },
          ]}
        >
          <View
            style={[
              styles.stockDot,
              {
                backgroundColor: stockColor,
              },
            ]}
          />

          <Text style={[styles.stockText, { color: stockColor }]}>
            {stockLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  mainRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  details: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  productName: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  category: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  price: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
  },

  manageButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
  },

  pressed: {
    opacity: 0.65,
  },

  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    gap: Spacing.xs,
  },

  cost: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  stockBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xxs,
    maxWidth: "100%",
  },

  stockDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.full,
  },

  stockText: {
    flexShrink: 1,
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.medium,
  },
});
