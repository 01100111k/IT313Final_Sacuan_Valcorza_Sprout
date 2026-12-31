import { useEffect, useRef, useState } from "react";

import {
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import {
    Minus,
    Package,
    PackagePlus,
    Plus,
    TriangleAlert,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";
import ProductAvatar from "@/components/ProductAvatar";

import { Product } from "@/types/product";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import { formatCurrency } from "@/utils/formatCurrency";

import { isValidWholeNumber } from "@/utils/productValidation";

type RestockModalProps = {
  visible: boolean;

  product: Product | null;

  onClose: () => void;

  onSubmit: (productId: string, quantity: number) => Promise<void>;
};

const quantityPresets = [5, 10, 20, 50];

export default function RestockModal({
  visible,
  product,
  onClose,
  onSubmit,
}: RestockModalProps) {
  const [quantity, setQuantity] = useState("1");

  const [error, setError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const processingRef = useRef(false);

  // Reset the form whenever it opens.

  useEffect(() => {
    if (visible) {
      setQuantity("1");
      setError(null);
      setSaving(false);
    }
  }, [visible, product?.id]);

  const currentStock = product?.stock ?? 0;

  const quantityNumber = Number(quantity);

  // Validate the restock quantity.

  const validQuantity =
    isValidWholeNumber(quantity) &&
    quantityNumber > 0 &&
    Number.isSafeInteger(currentStock + quantityNumber);

  const newStock = validQuantity ? currentStock + quantityNumber : currentStock;

  // Update quantity.

  const handleQuantityChange = (value: string) => {
    if (processingRef.current) return;

    setQuantity(value);
    setError(null);
  };

  // Increase quantity.

  const handleIncrease = () => {
    if (processingRef.current) return;

    const current = isValidWholeNumber(quantity) ? Number(quantity) : 0;

    const next = current + 1;

    if (
      !Number.isSafeInteger(next) ||
      !Number.isSafeInteger(currentStock + next)
    ) {
      return;
    }

    handleQuantityChange(String(next));
  };

  // Decrease quantity.

  const handleDecrease = () => {
    if (processingRef.current) return;

    const current = isValidWholeNumber(quantity) ? Number(quantity) : 1;

    handleQuantityChange(String(Math.max(1, current - 1)));
  };

  // Close the modal.

  const handleClose = () => {
    if (processingRef.current) return;

    Keyboard.dismiss();

    onClose();
  };

  // Validate and save restock quantity.

  const handleSubmit = async () => {
    if (processingRef.current || !product) {
      return;
    }

    Keyboard.dismiss();

    setError(null);

    if (!validQuantity) {
      setError("Enter a valid positive whole number.");

      return;
    }

    processingRef.current = true;
    setSaving(true);

    try {
      await onSubmit(product.id, quantityNumber);

      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to restock the product. Please try again.",
      );
    } finally {
      processingRef.current = false;
      setSaving(false);
    }
  };

  if (!product) {
    return null;
  }

  const isOutOfStock = currentStock <= 0;

  const isLowStock = currentStock > 0 && currentStock <= product.threshold;

  const stockColor = isOutOfStock
    ? Colors.error
    : isLowStock
      ? Colors.warning
      : Colors.primary;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      transparent={false}
      onRequestClose={handleClose}
    >
      {visible && (
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.container}
            edges={["top", "bottom", "left", "right"]}
          >
            <KeyboardAvoidingView
              style={styles.keyboardContainer}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              {/* Header */}

              <View style={styles.header}>
                <View style={styles.headerContent}>
                  <View style={styles.heading}>
                    <Text style={styles.title}>Restock product</Text>

                    <Text style={styles.subtitle}>
                      Add more units to your inventory.
                    </Text>
                  </View>

                  <Pressable
                    onPress={handleClose}
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityLabel="Close restock form"
                    style={styles.closeButton}
                  >
                    <X size={24} color={Colors.darkGreen} />
                  </Pressable>
                </View>
              </View>

              {/* Scrollable Content */}

              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.content}>
                  {/* Selected Product */}

                  <View style={styles.productCard}>
                    <ProductAvatar
                      name={product.name}
                      category={product.category}
                      imageUri={product.imageUri}
                      size={72}
                    />

                    <View style={styles.productDetails}>
                      <Text style={styles.productName}>{product.name}</Text>

                      <Text style={styles.category}>{product.category}</Text>

                      <Text style={styles.price}>
                        {formatCurrency(product.sellingPrice)}
                      </Text>
                    </View>
                  </View>

                  {/* Current Stock */}

                  <View style={styles.stockCard}>
                    <View style={styles.stockHeader}>
                      <Package size={20} color={stockColor} />

                      <Text style={styles.stockLabel}>Current stock</Text>
                    </View>

                    <View style={styles.stockRow}>
                      <Text style={[styles.stockValue, { color: stockColor }]}>
                        {currentStock}
                      </Text>

                      <Text style={styles.stockUnit}>units</Text>
                    </View>

                    <Text style={[styles.stockStatus, { color: stockColor }]}>
                      {isOutOfStock
                        ? "Out of stock"
                        : isLowStock
                          ? "Low stock"
                          : "In stock"}
                    </Text>
                  </View>

                  {/* Restock Quantity */}

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Quantity to add</Text>

                    <View style={styles.quantityRow}>
                      <Pressable
                        onPress={handleDecrease}
                        disabled={saving || quantityNumber <= 1}
                        accessibilityRole="button"
                        accessibilityLabel="Decrease quantity"
                        style={[
                          styles.quantityButton,
                          (saving || quantityNumber <= 1) && styles.disabled,
                        ]}
                      >
                        <Minus size={22} color={Colors.primary} />
                      </Pressable>

                      <View style={styles.quantityInput}>
                        <Input
                          value={quantity}
                          onChangeText={handleQuantityChange}
                          placeholder="1"
                          keyboardType="number-pad"
                          editable={!saving}
                          maxLength={10}
                          accessibilityLabel="Restock quantity"
                        />
                      </View>

                      <Pressable
                        onPress={handleIncrease}
                        disabled={saving}
                        accessibilityRole="button"
                        accessibilityLabel="Increase quantity"
                        style={[
                          styles.quantityButton,
                          saving && styles.disabled,
                        ]}
                      >
                        <Plus size={22} color={Colors.primary} />
                      </Pressable>
                    </View>

                    {/* Quick Quantity Presets */}

                    <Text style={styles.helperText}>Quick quantities</Text>

                    <View style={styles.presets}>
                      {quantityPresets.map((preset) => {
                        const active = quantityNumber === preset;

                        return (
                          <Pressable
                            key={preset}
                            disabled={saving}
                            onPress={() => handleQuantityChange(String(preset))}
                            accessibilityRole="button"
                            accessibilityLabel={`Add ${preset} units`}
                            accessibilityState={{
                              selected: active,
                              disabled: saving,
                            }}
                            style={[
                              styles.presetButton,
                              active && styles.activePreset,
                            ]}
                          >
                            <Text
                              style={[
                                styles.presetText,
                                active && styles.activePresetText,
                              ]}
                            >
                              +{preset}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {/* New Stock Preview */}

                  <View style={styles.previewCard}>
                    <View style={styles.stockHeader}>
                      <PackagePlus size={22} color={Colors.primary} />

                      <Text style={styles.previewTitle}>
                        New stock after restocking
                      </Text>
                    </View>

                    <View style={styles.stockRow}>
                      <Text style={styles.previewValue}>
                        {validQuantity ? newStock : "—"}
                      </Text>

                      <Text style={styles.stockUnit}>units</Text>
                    </View>

                    <Text style={styles.helperText}>
                      {validQuantity
                        ? `${currentStock} existing + ${quantityNumber} additional units`
                        : "Enter a valid quantity to preview your new stock."}
                    </Text>
                  </View>

                  {/* Low Stock Notice */}

                  {validQuantity && newStock <= product.threshold && (
                    <View style={styles.warningCard}>
                      <TriangleAlert size={20} color={Colors.warning} />

                      <Text style={styles.warningText}>
                        This product will still be low in stock after
                        restocking.
                      </Text>
                    </View>
                  )}

                  {/* Error Message */}

                  {error && (
                    <View style={styles.errorCard}>
                      <TriangleAlert size={20} color={Colors.error} />

                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  )}

                  {/* Form Actions */}

                  <View style={styles.actions}>
                    <Button
                      title={saving ? "Restocking..." : "Confirm restock"}
                      onPress={handleSubmit}
                      loading={saving}
                      disabled={saving || !validQuantity}
                      icon={<PackagePlus size={20} color={Colors.white} />}
                    />

                    <Button
                      title="Cancel"
                      variant="outline"
                      onPress={handleClose}
                      disabled={saving}
                    />
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  header: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  headerContent: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },

  heading: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    padding: Spacing.lg,
  },

  content: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    gap: Spacing.xl,
    paddingBottom: Spacing.xl,
  },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },

  productDetails: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  productName: {
    fontSize: Typography.size.lg,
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
  },

  stockCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },

  stockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },

  stockLabel: {
    flex: 1,
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    fontWeight: Typography.weight.medium,
  },

  stockRow: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  stockValue: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    fontVariant: ["tabular-nums"],
  },

  stockUnit: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  stockStatus: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
  },

  section: {
    gap: Spacing.md,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  quantityButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
  },

  quantityInput: {
    flex: 1,
    minWidth: 0,
  },

  disabled: {
    opacity: 0.4,
  },

  helperText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  presetButton: {
    flexGrow: 1,
    minWidth: 60,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  activePreset: {
    backgroundColor: Colors.primary,
  },

  presetText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  activePresetText: {
    color: Colors.white,
  },

  previewCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },

  previewTitle: {
    flex: 1,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  previewValue: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
  },

  warningCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  warningText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.warning,
    lineHeight: 20,
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.errorLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  errorText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.error,
    lineHeight: 20,
  },

  actions: {
    gap: Spacing.sm,
  },
});
