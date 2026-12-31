import { useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import {
  Bell,
  Camera,
  Images,
  Save,
  Trash2,
  TrendingUp,
  TriangleAlert,
} from "lucide-react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";
import ProductAvatar from "@/components/ProductAvatar";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import { ProductCategory } from "@/types/product";

import { formatCurrency } from "@/utils/formatCurrency";
import { showPermissionAlert } from "@/utils/permissionAlert";

import {
  ProductFormErrors,
  ProductFormValues,
  calculateProductProfit,
  hasProductFormErrors,
  initialProductFormValues,
  isValidWholeNumber,
  toProductInput,
  validateProductForm,
} from "@/utils/productValidation";

import {
  deleteProductImage,
  pickProductImage,
  takeProductPhoto,
} from "@/services/productImageService";

import type { NewProductInput } from "@/context/BusinessContext";

type ProductFormProps = {
  mode?: "add" | "edit";
  initialValues?: ProductFormValues;

  onSubmit: (product: NewProductInput) => Promise<void>;

  onCancel: () => void;
};

const categories: ProductCategory[] = ["Food", "Drinks", "Item"];

export default function ProductForm({
  mode = "add",
  initialValues = initialProductFormValues,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const { width, fontScale } = useWindowDimensions();

  const compactLayout = width < 360 || fontScale > 1.3;

  const [values, setValues] = useState<ProductFormValues>({
    ...initialValues,
  });

  const [errors, setErrors] = useState<ProductFormErrors>({});

  const [saving, setSaving] = useState(false);

  const [pickingImage, setPickingImage] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const busyRef = useRef(false);

  const originalImageRef = useRef(initialValues.imageUri);

  const draftImageRef = useRef<string | null>(null);

  const busy = saving || pickingImage;

  // Calculate profit automatically.

  const profit = useMemo(
    () => calculateProductProfit(values.sellingPrice, values.unitCost),
    [values.sellingPrice, values.unitCost],
  );

  // Update individual form fields.

  function updateField<K extends keyof ProductFormValues>(
    field: K,
    value: ProductFormValues[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => {
      const updated = { ...previous };

      delete updated[field];

      return updated;
    });

    setFormError(null);
  }

  // Take or choose a product image.

  const handlePickImage = async (getImage: () => Promise<string | null>) => {
    if (busyRef.current) return;

    Keyboard.dismiss();

    busyRef.current = true;
    setPickingImage(true);

    try {
      const imageUri = await getImage();

      if (!imageUri) return;

      const previousDraft = draftImageRef.current;

      draftImageRef.current = imageUri;

      updateField("imageUri", imageUri);

      // Remove the previous unsaved image.

      if (previousDraft && previousDraft !== imageUri) {
        await deleteProductImage(previousDraft);
      }
    } catch (error) {
      showPermissionAlert("Unable to select photo", error);
    } finally {
      busyRef.current = false;
      setPickingImage(false);
    }
  };

  // Remove the selected photo.

  const handleRemoveImage = async () => {
    if (busyRef.current) return;

    busyRef.current = true;
    setPickingImage(true);

    try {
      const draftImage = draftImageRef.current;

      draftImageRef.current = null;

      updateField("imageUri", null);

      if (draftImage) {
        await deleteProductImage(draftImage);
      }
    } catch (error) {
      console.warn("Unable to remove draft image:", error);
    } finally {
      busyRef.current = false;
      setPickingImage(false);
    }
  };

  // Cancel the form and clean up draft photos.

  const handleCancel = () => {
    if (busyRef.current) return;

    Keyboard.dismiss();

    const hasChanges = JSON.stringify(values) !== JSON.stringify(initialValues);

    const discardChanges = async () => {
      if (busyRef.current) return;

      busyRef.current = true;

      try {
        if (draftImageRef.current) {
          await deleteProductImage(draftImageRef.current);

          draftImageRef.current = null;
        }
      } finally {
        busyRef.current = false;
        onCancel();
      }
    };

    if (!hasChanges) {
      void discardChanges();
      return;
    }

    Alert.alert(
      "Discard changes?",
      "Your unsaved product information will be lost.",
      [
        {
          text: "Keep editing",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            void discardChanges();
          },
        },
      ],
    );
  };

  // Validate and save the product.

  const handleSubmit = async () => {
    if (busyRef.current) return;

    Keyboard.dismiss();

    setFormError(null);

    const validationErrors = validateProductForm(values);

    setErrors(validationErrors);

    if (hasProductFormErrors(validationErrors)) {
      setFormError("Please correct the highlighted fields.");

      return;
    }

    busyRef.current = true;
    setSaving(true);

    try {
      const productInput = toProductInput(values);

      await onSubmit(productInput);

      // The selected image now belongs
      // to the saved product.

      draftImageRef.current = null;

      // Remove the old image only after
      // the edited product is saved.

      const originalImage = originalImageRef.current;

      if (
        mode === "edit" &&
        originalImage &&
        originalImage !== values.imageUri
      ) {
        try {
          await deleteProductImage(originalImage);
        } catch (error) {
          console.warn("Unable to remove old product image:", error);
        }
      }

      originalImageRef.current = values.imageUri;
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save the product. Please try again.",
      );
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  const profitColor = profit.isLoss ? Colors.error : Colors.primary;

  return (
    <View style={styles.container}>
      {/* Product Photo */}

      <View style={styles.photoCard}>
        <ProductAvatar
          name={values.name}
          category={values.category}
          imageUri={values.imageUri}
          size={100}
        />

        <View style={styles.photoButtons}>
          <Pressable
            onPress={() => {
              void handlePickImage(takeProductPhoto);
            }}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Take product photo"
            style={({ pressed }) => [
              styles.photoButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <Camera size={18} color={Colors.primary} />

            <Text style={styles.photoButtonText}>Take photo</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void handlePickImage(pickProductImage);
            }}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Choose product photo from gallery"
            style={({ pressed }) => [
              styles.photoButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <Images size={18} color={Colors.primary} />

            <Text style={styles.photoButtonText}>Choose photo</Text>
          </Pressable>
        </View>

        {pickingImage ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : null}

        {values.imageUri && (
          <Pressable
            onPress={handleRemoveImage}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Remove product photo"
            style={styles.removePhotoButton}
          >
            <Trash2 size={16} color={Colors.error} />

            <Text style={styles.removePhotoText}>Remove photo</Text>
          </Pressable>
        )}

        <Text style={styles.photoHint}>
          Optional. Product initials will be displayed if no photo is added.
        </Text>
      </View>

      {/* Product Information */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Product information</Text>

        <Input
          label="Product name"
          placeholder="e.g. Chocolate Cookies"
          value={values.name}
          onChangeText={(text) => updateField("name", text)}
          error={errors.name}
          maxLength={100}
          autoCapitalize="words"
          editable={!busy}
          returnKeyType="done"
        />

        <Text style={styles.fieldLabel}>Category</Text>

        <View style={styles.categoryContainer}>
          {categories.map((category) => {
            const active = values.category === category;

            return (
              <Pressable
                key={category}
                disabled={busy}
                onPress={() => updateField("category", category)}
                accessibilityRole="button"
                accessibilityState={{
                  selected: active,
                  disabled: busy,
                }}
                style={[styles.categoryButton, active && styles.activeCategory]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    active && styles.activeCategoryText,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {errors.category && (
          <Text style={styles.errorText}>{errors.category}</Text>
        )}
      </View>

      {/* Pricing */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pricing</Text>

        <View
          style={[styles.fieldRow, compactLayout && styles.compactFieldRow]}
        >
          <View style={[styles.field, compactLayout && styles.compactField]}>
            <Input
              label="Selling price (₱)"
              placeholder="0.00"
              value={values.sellingPrice}
              onChangeText={(text) => updateField("sellingPrice", text)}
              error={errors.sellingPrice}
              keyboardType="decimal-pad"
              editable={!busy}
              maxLength={15}
            />
          </View>

          <View style={[styles.field, compactLayout && styles.compactField]}>
            <Input
              label="Unit cost (₱)"
              placeholder="0.00"
              value={values.unitCost}
              onChangeText={(text) => updateField("unitCost", text)}
              error={errors.unitCost}
              keyboardType="decimal-pad"
              editable={!busy}
              maxLength={15}
            />
          </View>
        </View>

        {/* Automatic Profit Preview */}

        <View style={[styles.profitCard, profit.isLoss && styles.lossCard]}>
          <View style={styles.profitHeader}>
            {profit.isLoss ? (
              <TriangleAlert size={20} color={Colors.error} />
            ) : (
              <TrendingUp size={20} color={Colors.primary} />
            )}

            <Text style={[styles.profitTitle, { color: profitColor }]}>
              Profit preview
            </Text>
          </View>

          <View
            style={[styles.profitRow, compactLayout && styles.compactFieldRow]}
          >
            <View
              style={[styles.profitItem, compactLayout && styles.compactField]}
            >
              <Text style={styles.profitLabel}>Gross profit per unit</Text>

              <Text style={[styles.profitValue, { color: profitColor }]}>
                {profit.isValid ? formatCurrency(profit.grossProfit) : "—"}
              </Text>
            </View>

            <View
              style={[styles.profitItem, compactLayout && styles.compactField]}
            >
              <Text style={styles.profitLabel}>Profit margin</Text>

              <Text style={[styles.profitValue, { color: profitColor }]}>
                {profit.isValid ? `${profit.profitMargin.toFixed(2)}%` : "—"}
              </Text>
            </View>
          </View>

          {!profit.isValid && (
            <Text style={styles.helperText}>
              Enter your selling price and unit cost to calculate profit.
            </Text>
          )}

          {profit.isValid && profit.isLoss && (
            <Text style={styles.errorText}>
              Selling price is below unit cost. Each sale will result in a gross
              loss.
            </Text>
          )}

          {profit.isValid && profit.grossProfit === 0 && (
            <Text style={styles.helperText}>
              Break-even: no gross profit or loss.
            </Text>
          )}
        </View>
      </View>

      {/* Inventory */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Inventory</Text>

        <View
          style={[styles.fieldRow, compactLayout && styles.compactFieldRow]}
        >
          <View style={[styles.field, compactLayout && styles.compactField]}>
            <Input
              label={mode === "add" ? "Initial stock" : "Stock quantity"}
              placeholder="0"
              value={values.stock}
              onChangeText={(text) => updateField("stock", text)}
              error={errors.stock}
              keyboardType="number-pad"
              editable={!busy}
              maxLength={10}
            />
          </View>

          <View style={[styles.field, compactLayout && styles.compactField]}>
            <Input
              label="Low-stock threshold"
              placeholder={initialValues.threshold}
              value={values.threshold}
              onChangeText={(text) => updateField("threshold", text)}
              error={errors.threshold}
              keyboardType="number-pad"
              editable={!busy}
              maxLength={16}
            />
          </View>
        </View>

        <View style={styles.stockNotice}>
          <Bell size={20} color={Colors.warning} />

          <Text style={styles.stockNoticeText}>
            {isValidWholeNumber(values.threshold)
              ? Number(values.threshold) === 0
                ? "Positive stock will not trigger low-stock alerts. Out-of-stock alerts are separate."
                : `Positive stock at or below ${Number(values.threshold)} units is low stock. Alerts depend on your notification preferences.`
              : "Enter a valid low-stock threshold."}
          </Text>
        </View>
      </View>

      {/* Form Error */}

      {formError && (
        <View style={styles.errorCard}>
          <TriangleAlert size={20} color={Colors.error} />

          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      )}

      {/* Form Actions */}

      <View style={styles.actions}>
        <Button
          title={
            saving
              ? "Saving product..."
              : mode === "add"
                ? "Save product"
                : "Save changes"
          }
          onPress={handleSubmit}
          loading={saving}
          disabled={busy}
          icon={<Save size={20} color={Colors.white} />}
        />

        <Button
          title="Cancel"
          variant="outline"
          onPress={handleCancel}
          disabled={busy}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xl,
    paddingBottom: Spacing.xl,
  },

  photoCard: {
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },

  photoButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: Spacing.sm,
  },

  photoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },

  photoButtonText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
    flexShrink: 1,
  },

  photoHint: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },

  removePhotoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    gap: Spacing.xs,
  },

  removePhotoText: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.error,
  },

  pressed: {
    opacity: 0.7,
  },

  disabled: {
    opacity: 0.5,
  },

  section: {
    gap: Spacing.md,
  },

  sectionTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  fieldLabel: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
  },

  categoryContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  categoryButton: {
    flexGrow: 1,
    minWidth: 80,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
  },

  activeCategory: {
    backgroundColor: Colors.primary,
  },

  categoryText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.textSecondary,
  },

  activeCategoryText: {
    color: Colors.white,
  },

  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },

  compactFieldRow: {
    flexDirection: "column",
  },

  field: {
    flex: 1,
    minWidth: 0,
  },

  compactField: {
    flex: 0,
    width: "100%",
  },

  profitCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },

  lossCard: {
    backgroundColor: Colors.errorLight,
  },

  profitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },

  profitTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    flexShrink: 1,
  },

  profitRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },

  profitItem: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  profitLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  profitValue: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    fontVariant: ["tabular-nums"],
  },

  helperText: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },

  stockNotice: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.warningLight,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  stockNoticeText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.warning,
    lineHeight: 20,
  },

  errorText: {
    fontSize: Typography.size.sm,
    color: Colors.error,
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

  formErrorText: {
    flex: 1,
    fontSize: Typography.size.sm,
    color: Colors.error,
    lineHeight: 20,
  },

  actions: {
    gap: Spacing.sm,
  },
});
