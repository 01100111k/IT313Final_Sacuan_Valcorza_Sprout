import { useEffect, useRef, useState } from "react";

import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { ShieldCheck, Trash2, TriangleAlert } from "lucide-react-native";

import Button from "@/components/Button";
import ProductAvatar from "@/components/ProductAvatar";

import { Product } from "@/types/product";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import { formatCurrency } from "@/utils/formatCurrency";

type DeleteProductModalProps = {
  visible: boolean;

  product: Product | null;

  onClose: () => void;

  onConfirm: (productId: string) => Promise<void>;
};

export default function DeleteProductModal({
  visible,
  product,
  onClose,
  onConfirm,
}: DeleteProductModalProps) {
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const processingRef = useRef(false);

  // Reset the modal when opened.

  useEffect(() => {
    if (visible) {
      setError(null);
      setDeleting(false);
    }
  }, [visible, product?.id]);

  // Close the confirmation modal.

  const handleClose = () => {
    if (processingRef.current) {
      return;
    }

    onClose();
  };

  // Confirm product deletion.

  const handleDelete = async () => {
    if (!product || processingRef.current) {
      return;
    }

    processingRef.current = true;

    setDeleting(true);
    setError(null);

    try {
      await onConfirm(product.id);

      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete the product. Please try again.",
      );
    } finally {
      processingRef.current = false;
      setDeleting(false);
    }
  };

  if (!product) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      {visible && (
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.overlay}
            edges={["top", "bottom", "left", "right"]}
          >
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalCard} accessibilityViewIsModal={true}>
                {/* Confirmation Header */}

                <View style={styles.header}>
                  <View style={styles.deleteIcon}>
                    <Trash2 size={32} color={Colors.error} />
                  </View>

                  <Text style={styles.title} accessibilityRole="header">
                    Delete product?
                  </Text>

                  <Text style={styles.subtitle}>
                    Are you sure you want to delete this product?
                  </Text>
                </View>

                {/* Selected Product */}

                <View style={styles.productCard}>
                  <ProductAvatar
                    name={product.name}
                    category={product.category}
                    imageUri={product.imageUri}
                    size={64}
                  />

                  <View style={styles.productDetails}>
                    <Text style={styles.productName}>{product.name}</Text>

                    <Text style={styles.category}>{product.category}</Text>

                    <Text style={styles.price}>
                      {formatCurrency(product.sellingPrice)}
                    </Text>

                    <Text style={styles.stockText}>
                      {product.stock} {product.stock === 1 ? "unit" : "units"}{" "}
                      remaining
                    </Text>
                  </View>
                </View>

                {/* Permanent Deletion Warning */}

                <View style={styles.warningCard}>
                  <TriangleAlert size={22} color={Colors.warning} />

                  <View style={styles.warningContent}>
                    <Text style={styles.warningTitle}>
                      This action cannot be undone.
                    </Text>

                    <Text style={styles.warningText}>
                      The product and its remaining stock will be removed from
                      your inventory.
                    </Text>
                  </View>
                </View>

                {/* Historical Sales Protection */}

                <View style={styles.protectionRow}>
                  <ShieldCheck size={22} color={Colors.primary} />

                  <Text style={styles.protectionText}>
                    Previous sales and transaction records will remain intact.
                  </Text>
                </View>

                {/* Error Message */}

                {error && (
                  <View style={styles.errorCard}>
                    <TriangleAlert size={20} color={Colors.error} />

                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {/* Confirmation Actions */}

                <View style={styles.actions}>
                  <Pressable
                    onPress={handleDelete}
                    disabled={deleting}
                    accessibilityRole="button"
                    accessibilityLabel="Delete product"
                    accessibilityState={{
                      disabled: deleting,
                      busy: deleting,
                    }}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      pressed && styles.pressed,
                      deleting && styles.disabled,
                    ]}
                  >
                    {deleting ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <Trash2 size={20} color={Colors.white} />
                    )}

                    <Text style={styles.deleteButtonText}>
                      {deleting ? "Deleting..." : "Delete product"}
                    </Text>
                  </Pressable>

                  <Button
                    title="Cancel"
                    variant="outline"
                    onPress={handleClose}
                    disabled={deleting}
                  />
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },

  modalCard: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: Colors.white,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },

  header: {
    alignItems: "center",
    gap: Spacing.sm,
  },

  deleteIcon: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    backgroundColor: Colors.errorLight,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  productDetails: {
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
  },

  stockText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  warningCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  warningContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  warningTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.warning,
  },

  warningText: {
    fontSize: Typography.size.sm,
    color: Colors.warning,
    lineHeight: 20,
  },

  protectionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },

  protectionText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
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

  deleteButton: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.error,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },

  deleteButtonText: {
    flexShrink: 1,
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.white,
    textAlign: "center",
  },

  pressed: {
    opacity: 0.8,
  },

  disabled: {
    opacity: 0.6,
  },
});
