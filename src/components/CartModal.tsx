import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    ArrowLeft,
    ArrowRight,
    Minus,
    Plus,
    ShoppingCart,
    Trash2,
} from "lucide-react-native";

import Button from "@/components/Button";
import ProductAvatar from "@/components/ProductAvatar";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import { CartItem } from "@/types/cart";

import { formatCurrency } from "@/utils/formatCurrency";

type CartModalProps = {
  visible: boolean;
  items: CartItem[];
  onClose: () => void;
  onIncrease: (productId: string) => void;
  onDecrease: (productId: string) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
};

export default function CartModal({
  visible,
  items,
  onClose,
  onIncrease,
  onDecrease,
  onRemove,
  onClear,
  onCheckout,
}: CartModalProps) {
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  const totalAmount =
    items.reduce(
      (total, item) =>
        total + Math.round(item.product.sellingPrice * 100) * item.quantity,
      0,
    ) / 100;

  const handleClearCart = () => {
    Alert.alert("Clear cart?", "Remove all products from your current sale?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Clear",
        style: "destructive",
        onPress: onClear,
      },
    ]);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.screenContent}>
          {/* Cart Header */}

          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Back to cashier"
              style={styles.headerButton}
            >
              <ArrowLeft size={24} color={Colors.darkGreen} />
            </Pressable>

            <View style={styles.heading}>
              <Text style={styles.title}>Your cart</Text>

              <Text style={styles.subtitle}>
                {itemCount} {itemCount === 1 ? "item" : "items"} in cart
              </Text>
            </View>

            {items.length > 0 && (
              <Pressable
                onPress={handleClearCart}
                accessibilityRole="button"
                accessibilityLabel="Clear cart"
                style={styles.headerButton}
              >
                <Trash2 size={22} color={Colors.error} />
              </Pressable>
            )}
          </View>

          {/* Cart Items */}

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {items.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <ShoppingCart size={42} color={Colors.primary} />
                </View>

                <Text style={styles.emptyTitle}>Your cart is empty</Text>

                <Text style={styles.emptyDescription}>
                  Add products from the cashier to start a new sale.
                </Text>

                <Button title="Browse products" onPress={onClose} />
              </View>
            ) : (
              items.map(({ product, quantity }) => {
                const subtotal =
                  (Math.round(product.sellingPrice * 100) * quantity) / 100;

                const maximumReached = quantity >= product.stock;

                return (
                  <View key={product.id} style={styles.itemCard}>
                    <View style={styles.itemHeader}>
                      <ProductAvatar
                        name={product.name}
                        category={product.category}
                        imageUri={product.imageUri}
                        size={56}
                      />

                      <View style={styles.itemDetails}>
                        <Text style={styles.productName}>{product.name}</Text>

                        <Text style={styles.unitPrice}>
                          {formatCurrency(product.sellingPrice)} each
                        </Text>

                        <Text style={styles.stockText}>
                          {product.stock} in stock
                        </Text>
                      </View>

                      <Pressable
                        onPress={() => onRemove(product.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${product.name}`}
                        style={styles.removeButton}
                      >
                        <Trash2 size={19} color={Colors.error} />
                      </Pressable>
                    </View>

                    <View style={styles.itemFooter}>
                      <View style={styles.quantityControls}>
                        <Pressable
                          onPress={() => onDecrease(product.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Decrease ${product.name} quantity`}
                          style={styles.quantityButton}
                        >
                          <Minus size={18} color={Colors.darkGreen} />
                        </Pressable>

                        <Text style={styles.quantity}>{quantity}</Text>

                        <Pressable
                          onPress={() => onIncrease(product.id)}
                          disabled={maximumReached}
                          accessibilityRole="button"
                          accessibilityLabel={`Increase ${product.name} quantity`}
                          accessibilityState={{
                            disabled: maximumReached,
                          }}
                          style={[
                            styles.quantityButton,
                            maximumReached && styles.disabledButton,
                          ]}
                        >
                          <Plus
                            size={18}
                            color={
                              maximumReached ? Colors.textMuted : Colors.primary
                            }
                          />
                        </Pressable>
                      </View>

                      <Text style={styles.subtotal}>
                        {formatCurrency(subtotal)}
                      </Text>
                    </View>

                    {maximumReached && (
                      <Text style={styles.limitText}>
                        Maximum available stock reached
                      </Text>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Checkout Summary */}

          {items.length > 0 && (
            <View style={styles.checkoutSection}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total items</Text>

                <Text style={styles.summaryValue}>{itemCount}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>Total amount</Text>

                <Text style={styles.totalAmount}>
                  {formatCurrency(totalAmount)}
                </Text>
              </View>

              <Button
                title="Proceed to checkout"
                onPress={onCheckout}
                icon={<ArrowRight size={20} color={Colors.white} />}
              />

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={styles.continueButton}
              >
                <Text style={styles.continueText}>Continue shopping</Text>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  screenContent: {
    flex: 1,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  headerButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  heading: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  itemCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },

  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  itemDetails: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  productName: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  unitPrice: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  stockText: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
  },

  removeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  itemFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },

  quantityButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  disabledButton: {
    backgroundColor: Colors.surface,
    opacity: 0.6,
  },

  quantity: {
    minWidth: 28,
    textAlign: "center",
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  subtotal: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  limitText: {
    fontSize: Typography.size.xs,
    color: Colors.warning,
  },

  checkoutSection: {
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  summaryLabel: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  summaryValue: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  totalLabel: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  totalAmount: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
  },

  continueButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },

  continueText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
  },

  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});
