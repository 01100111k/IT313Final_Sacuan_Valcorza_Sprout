import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import {
    ChevronRight,
    PackagePlus,
    SquarePen,
    Trash2,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";
import ProductAvatar from "@/components/ProductAvatar";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";
import { Product } from "@/types/product";

type ProductActionsModalProps = {
  visible: boolean;
  product: Product | null;
  onClose: () => void;
  onEdit: () => void;
  onRestock: () => void;
  onDelete: () => void;
};

export default function ProductActionsModal({
  visible,
  product,
  onClose,
  onEdit,
  onRestock,
  onDelete,
}: ProductActionsModalProps) {
  if (!product) {
    return null;
  }

  const actions = [
    {
      id: "edit",
      title: "Edit product",
      description: "Update product information",
      Icon: SquarePen,
      color: Colors.primary,
      background: Colors.primaryLight,
      onPress: onEdit,
    },
    {
      id: "restock",
      title: "Restock product",
      description: "Add more inventory",
      Icon: PackagePlus,
      color: Colors.primary,
      background: Colors.primaryLight,
      onPress: onRestock,
    },
    {
      id: "delete",
      title: "Delete product",
      description: "Remove from inventory",
      Icon: Trash2,
      color: Colors.error,
      background: Colors.errorLight,
      onPress: onDelete,
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      {visible && (
        <SafeAreaProvider>
          <SafeAreaView
            style={styles.overlay}
            edges={["top", "bottom", "left", "right"]}
          >
            <Pressable
              style={styles.backdrop}
              onPress={onClose}
              accessibilityLabel="Close product menu"
              accessibilityRole="button"
            />

            <View style={styles.sheet} accessibilityViewIsModal>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
              >
                <View style={styles.handle} />

                {/* Header */}

                <View style={styles.header}>
                  <Text style={styles.title}>Manage product</Text>

                  <Pressable
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close menu"
                    style={styles.closeButton}
                  >
                    <X size={22} color={Colors.textSecondary} />
                  </Pressable>
                </View>

                {/* Selected Product */}

                <View style={styles.productCard}>
                  <ProductAvatar
                    name={product.name}
                    category={product.category}
                    imageUri={product.imageUri}
                    size={56}
                  />

                  <View style={styles.productDetails}>
                    <Text style={styles.productName}>{product.name}</Text>

                    <Text style={styles.subtitle}>{product.category}</Text>

                    <Text style={styles.subtitle}>
                      {product.stock} {product.stock === 1 ? "unit" : "units"}{" "}
                      available
                    </Text>
                  </View>
                </View>

                {/* Product Actions */}

                <View style={styles.actions}>
                  {actions.map((action) => (
                    <Pressable
                      key={action.id}
                      onPress={action.onPress}
                      accessibilityRole="button"
                      accessibilityLabel={action.title}
                      style={({ pressed }) => [
                        styles.actionRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.actionIcon,
                          {
                            backgroundColor: action.background,
                          },
                        ]}
                      >
                        <action.Icon size={22} color={action.color} />
                      </View>

                      <View style={styles.actionDetails}>
                        <Text
                          style={[styles.actionTitle, { color: action.color }]}
                        >
                          {action.title}
                        </Text>

                        <Text style={styles.subtitle}>
                          {action.description}
                        </Text>
                      </View>

                      <ChevronRight size={18} color={Colors.textMuted} />
                    </Pressable>
                  ))}
                </View>

                <Button title="Cancel" variant="outline" onPress={onClose} />
              </ScrollView>
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },

  backdrop: {
    flex: 1,
  },

  sheet: {
    width: "100%",
    maxWidth: 600,
    maxHeight: "90%",
    alignSelf: "center",
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
  },

  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },

  handle: {
    width: 36,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.disabled,
    alignSelf: "center",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  title: {
    flex: 1,
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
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

  subtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  actions: {
    gap: Spacing.xs,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 72,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },

  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  actionDetails: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  actionTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
  },

  pressed: {
    opacity: 0.65,
  },
});
