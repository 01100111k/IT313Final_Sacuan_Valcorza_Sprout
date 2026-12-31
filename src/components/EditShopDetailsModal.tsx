import { useEffect, useRef, useState } from "react";

import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Info, Mail, MapPin, Phone, Store, X } from "lucide-react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";

import { Colors } from "@/constants/colors";
import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

import type { ShopDetails, ShopDetailsUpdate } from "@/types/settings";

import {
    SHOP_LIMITS,
    type ShopFormErrors,
    type ShopFormValues,
    hasShopChanges,
    hasShopFormErrors,
    toShopDetailsUpdate,
    toShopFormValues,
    validateShopForm,
} from "@/utils/shopValidation";

// ========================================
// MODAL PROPERTIES
// ========================================

type EditShopDetailsModalProps = {
  visible: boolean;

  shop: ShopDetails;

  onClose: () => void;

  onSubmit: (updates: ShopDetailsUpdate) => Promise<void>;
};

// ========================================
// EDIT SHOP DETAILS MODAL
// ========================================

export default function EditShopDetailsModal({
  visible,
  shop,
  onClose,
  onSubmit,
}: EditShopDetailsModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Form state.

  const [values, setValues] = useState<ShopFormValues>(() =>
    toShopFormValues(shop),
  );

  const [errors, setErrors] = useState<ShopFormErrors>({});

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  // Preserve the original shop details.

  const originalShopRef = useRef(shop);

  const wasVisibleRef = useRef(false);

  const busyRef = useRef(false);

  // Reset the form whenever the modal opens.

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      originalShopRef.current = shop;

      setValues(toShopFormValues(shop));

      setErrors({});

      setSubmitError(null);

      setSaving(false);

      busyRef.current = false;
    }

    wasVisibleRef.current = visible;
  }, [visible, shop]);

  // Detect unsaved changes.

  const changed = hasShopChanges(values, originalShopRef.current);

  // ========================================
  // FORM HANDLERS
  // ========================================

  const handleFieldChange = (field: keyof ShopFormValues, value: string) => {
    if (busyRef.current) {
      return;
    }

    setValues((current) => ({
      ...current,

      [field]: value,
    }));

    // Clear the error for the edited field.

    setErrors((current) => ({
      ...current,

      [field]: undefined,
    }));

    setSubmitError(null);
  };

  // Confirm before discarding changes.

  const handleRequestClose = () => {
    if (busyRef.current) {
      return;
    }

    if (!changed) {
      onClose();

      return;
    }

    Alert.alert(
      "Discard changes?",
      "Your unsaved shop information will be lost.",
      [
        {
          text: "Keep editing",

          style: "cancel",
        },

        {
          text: "Discard",

          style: "destructive",

          onPress: onClose,
        },
      ],
    );
  };

  // Validate and save shop information.

  const handleSave = async () => {
    if (busyRef.current || !changed) {
      return;
    }

    const validationErrors = validateShopForm(values);

    setErrors(validationErrors);

    setSubmitError(null);

    if (hasShopFormErrors(validationErrors)) {
      return;
    }

    busyRef.current = true;

    setSaving(true);

    try {
      const updates = toShopDetailsUpdate(values);

      // Persist changes through
      // the parent Settings screen.

      await onSubmit(updates);

      originalShopRef.current = {
        ...originalShopRef.current,

        ...updates,
      };

      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save your shop details. Please try again.",
      );
    } finally {
      busyRef.current = false;

      setSaving(false);
    }
  };

  // ========================================
  // MODAL INTERFACE
  // ========================================

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleRequestClose}
      statusBarTranslucent={false}
    >
      <SafeAreaView
        style={styles.safeArea}
        edges={["top", "bottom", "left", "right"]}
      >
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,

              {
                paddingHorizontal: compact ? Spacing.md : Spacing.screenPadding,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              {/* Modal heading */}

              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text accessibilityRole="header" style={styles.title}>
                    Shop details
                  </Text>

                  <Text style={styles.subtitle}>
                    Manage your business information.
                  </Text>
                </View>

                <Pressable
                  onPress={handleRequestClose}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Close shop details"
                  accessibilityState={{
                    disabled: saving,
                  }}
                  style={({ pressed }) => [
                    styles.closeButton,

                    pressed && styles.pressed,

                    saving && styles.disabled,
                  ]}
                >
                  <X size={22} color={Colors.textSecondary} />
                </Pressable>
              </View>

              {/* Business illustration */}

              <View style={styles.illustration}>
                <View style={styles.shopIcon}>
                  <Store size={36} color={Colors.primary} />
                </View>

                <Text style={styles.illustrationTitle}>
                  Your business profile
                </Text>

                <Text style={styles.illustrationSubtitle}>
                  Personalize your campus shop.
                </Text>
              </View>

              {/* Shop information form */}

              <View style={styles.form}>
                {/* Shop name */}

                <View style={styles.field}>
                  <Input
                    label="Shop name *"
                    placeholder="Enter your shop name"
                    value={values.name}
                    onChangeText={(value) => handleFieldChange("name", value)}
                    error={errors.name}
                    editable={!saving}
                    maxLength={SHOP_LIMITS.maxNameLength}
                    autoCapitalize="words"
                    autoCorrect={false}
                    icon={<Store size={20} color={Colors.textMuted} />}
                  />

                  <Text style={styles.characterCount}>
                    {values.name.length}/{SHOP_LIMITS.maxNameLength}
                  </Text>
                </View>

                {/* Shop address */}

                <View style={styles.field}>
                  <Input
                    label="Shop address (optional)"
                    placeholder="Enter business location"
                    value={values.address}
                    onChangeText={(value) =>
                      handleFieldChange("address", value)
                    }
                    error={errors.address}
                    editable={!saving}
                    maxLength={SHOP_LIMITS.maxAddressLength}
                    autoCapitalize="sentences"
                    icon={<MapPin size={20} color={Colors.textMuted} />}
                  />

                  <Text style={styles.characterCount}>
                    {values.address.length}/{SHOP_LIMITS.maxAddressLength}
                  </Text>
                </View>

                {/* Contact number */}

                <View style={styles.field}>
                  <Input
                    label="Contact number (optional)"
                    placeholder="09XX XXX XXXX"
                    value={values.contactNumber}
                    onChangeText={(value) =>
                      handleFieldChange("contactNumber", value)
                    }
                    error={errors.contactNumber}
                    editable={!saving}
                    maxLength={SHOP_LIMITS.maxContactLength}
                    keyboardType="phone-pad"
                    autoCorrect={false}
                    icon={<Phone size={20} color={Colors.textMuted} />}
                  />
                </View>

                {/* Business email */}

                <View style={styles.field}>
                  <Input
                    label="Shop email (optional)"
                    placeholder="shop@example.com"
                    value={values.email}
                    onChangeText={(value) => handleFieldChange("email", value)}
                    error={errors.email}
                    editable={!saving}
                    maxLength={SHOP_LIMITS.maxEmailLength}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    icon={<Mail size={20} color={Colors.textMuted} />}
                  />

                  <Text style={styles.helperText}>
                    This is your business contact email, not your account login
                    email.
                  </Text>
                </View>
              </View>

              {/* Business information notice */}

              <View style={styles.infoCard}>
                <Info size={20} color={Colors.primary} />

                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>
                    About your shop information
                  </Text>

                  <Text style={styles.infoText}>
                    Your shop information can appear on receipts and exported
                    reports once synchronization is connected.
                  </Text>

                  <Text style={styles.infoText}>
                    Only provide business contact details you are comfortable
                    sharing with customers.
                  </Text>
                </View>
              </View>

              {/* Submission error */}

              {submitError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorTitle}>
                    Unable to save shop details
                  </Text>

                  <Text style={styles.errorMessage}>{submitError}</Text>
                </View>
              ) : null}

              {/* Form actions */}

              <View style={styles.actions}>
                <Button
                  title="Save changes"
                  onPress={() => {
                    void handleSave();
                  }}
                  loading={saving}
                  disabled={saving || !changed}
                />

                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={handleRequestClose}
                  disabled={saving}
                />

                <Text style={styles.footerText}>
                  Only the shop name is required.
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// ========================================
// MODAL STYLES
// ========================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,

    backgroundColor: Colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,

    paddingTop: Spacing.lg,

    paddingBottom: Spacing.xxl,
  },

  content: {
    width: "100%",

    maxWidth: 480,

    alignSelf: "center",

    gap: Spacing.xl,
  },

  header: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.md,
  },

  headerText: {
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
    fontSize: Typography.size.md,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.normal,
  },

  closeButton: {
    width: 44,

    height: 44,

    borderRadius: Radius.full,

    backgroundColor: Colors.surface,

    alignItems: "center",

    justifyContent: "center",
  },

  illustration: {
    alignItems: "center",

    gap: Spacing.xs,

    paddingVertical: Spacing.sm,
  },

  shopIcon: {
    width: 80,

    height: 80,

    borderRadius: Radius.xxl,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",

    marginBottom: Spacing.xs,
  },

  illustrationTitle: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,

    textAlign: "center",
  },

  illustrationSubtitle: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    textAlign: "center",
  },

  form: {
    gap: Spacing.lg,
  },

  field: {
    gap: Spacing.xs,
  },

  characterCount: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    textAlign: "right",
  },

  helperText: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  infoCard: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.sm,

    padding: Spacing.md,

    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.md,
  },

  infoContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xs,
  },

  infoTitle: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,
  },

  infoText: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  errorCard: {
    backgroundColor: Colors.errorLight,

    borderRadius: Radius.md,

    padding: Spacing.md,

    gap: Spacing.xs,
  },

  errorTitle: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.error,
  },

  errorMessage: {
    fontSize: Typography.size.sm,

    color: Colors.error,

    lineHeight: Typography.lineHeight.tight,
  },

  actions: {
    gap: Spacing.sm,
  },

  footerText: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    textAlign: "center",

    lineHeight: Typography.lineHeight.tight,
  },

  pressed: {
    opacity: 0.7,
  },

  disabled: {
    opacity: 0.5,
  },
});
