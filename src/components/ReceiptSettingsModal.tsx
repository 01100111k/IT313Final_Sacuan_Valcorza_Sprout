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
    TextInput,
    View,
    useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    Info,
    Mail,
    MapPin,
    Phone,
    Receipt,
    Sprout,
    User,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";
import SettingsSection from "@/components/SettingsSection";
import SettingsToggle from "@/components/SettingsToggle";

import { Colors } from "@/constants/colors";
import { Typography } from "@/constants/typography";

import { Radius, Spacing } from "@/constants/spacing";

import type {
    ReceiptSettings,
    ReceiptSettingsUpdate,
    SellerProfile,
    ShopDetails,
} from "@/types/settings";

import {
    RECEIPT_LIMITS,
    type ReceiptFormErrors,
    type ReceiptFormValues,
    hasReceiptChanges,
    hasReceiptFormErrors,
    toReceiptFormValues,
    toReceiptSettingsUpdate,
    validateReceiptForm,
} from "@/utils/shopValidation";

import { formatCurrency } from "@/utils/formatCurrency";

// ========================================
// MODAL PROPERTIES
// ========================================

type ReceiptSettingsModalProps = {
  visible: boolean;

  receipt: ReceiptSettings;

  shop: ShopDetails;

  profile: SellerProfile;

  onClose: () => void;

  onSubmit: (updates: ReceiptSettingsUpdate) => Promise<void>;
};

type ReceiptPreviewProps = {
  values: ReceiptFormValues;

  shop: ShopDetails;

  profile: SellerProfile;
};

type ReceiptAmountRowProps = {
  label: string;

  amount: number;

  emphasized?: boolean;
};

// ========================================
// RECEIPT AMOUNT ROW
// ========================================

function ReceiptAmountRow({
  label,
  amount,
  emphasized = false,
}: ReceiptAmountRowProps) {
  return (
    <View style={styles.previewRow}>
      <Text
        style={[styles.previewRowLabel, emphasized && styles.previewTotalLabel]}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.previewRowAmount,

          emphasized && styles.previewTotalAmount,
        ]}
      >
        {formatCurrency(amount)}
      </Text>
    </View>
  );
}

// ========================================
// LIVE RECEIPT PREVIEW
// ========================================

function ReceiptPreview({ values, shop, profile }: ReceiptPreviewProps) {
  const shopName = shop.name.trim() || "Your campus shop";

  const shopAddress = shop.address.trim();

  const contactNumber = shop.contactNumber.trim();

  const shopEmail = shop.email.trim();

  const sellerName = profile.name.trim() || "Seller";

  const footer = values.footerMessage.trim();

  // Sample transaction for preview only.
  // These values do not affect sales
  // or inventory records.

  const sampleItems = [
    {
      id: "preview-1",
      name: "Iced Coffee",
      quantity: 2,
      price: 45,
    },
    {
      id: "preview-2",
      name: "Chocolate Cookies",
      quantity: 1,
      price: 25,
    },
  ];

  const total = sampleItems.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0,
  );

  const cashReceived = 150;

  const change = cashReceived - total;

  return (
    <View style={styles.previewCard}>
      {/* Receipt heading */}

      <View style={styles.previewHeader}>
        <Sprout size={30} color={Colors.primary} />

        <Text style={styles.previewBrand}>sprout</Text>

        <Text style={styles.previewShopName}>{shopName}</Text>

        {/* Optional shop information */}

        {values.showShopAddress && shopAddress ? (
          <Text style={styles.previewMeta}>{shopAddress}</Text>
        ) : null}

        {values.showContactNumber && contactNumber ? (
          <Text style={styles.previewMeta}>{contactNumber}</Text>
        ) : null}

        {values.showShopEmail && shopEmail ? (
          <Text style={styles.previewMeta}>{shopEmail}</Text>
        ) : null}

        {values.showSellerName ? (
          <Text style={styles.previewMeta}>Seller: {sellerName}</Text>
        ) : null}
      </View>

      <View style={styles.previewDivider} />

      {/* Sample transaction details */}

      <View style={styles.previewTransaction}>
        <Text style={styles.previewReceiptTitle}>SALES RECEIPT</Text>

        <Text style={styles.previewMeta}>Receipt #SAMPLE-001</Text>

        <Text style={styles.previewMeta}>Sample transaction</Text>
      </View>

      <View style={styles.previewDivider} />

      {/* Sample purchased products */}

      <View style={styles.previewItems}>
        {sampleItems.map((item) => (
          <View key={item.id} style={styles.previewRow}>
            <View style={styles.previewItemDetails}>
              <Text style={styles.previewItemName}>{item.name}</Text>

              <Text style={styles.previewItemMeta}>
                {item.quantity} × {formatCurrency(item.price)}
              </Text>
            </View>

            <Text style={styles.previewRowAmount}>
              {formatCurrency(item.quantity * item.price)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.previewDivider} />

      {/* Payment summary */}

      <View style={styles.previewSummary}>
        <ReceiptAmountRow label="Total" amount={total} emphasized />

        <ReceiptAmountRow label="Cash received" amount={cashReceived} />

        <ReceiptAmountRow label="Change" amount={change} />
      </View>

      {/* Optional receipt footer */}

      {footer ? (
        <>
          <View style={styles.previewDivider} />

          <Text style={styles.previewFooter}>{footer}</Text>
        </>
      ) : null}

      <Text style={styles.previewSampleLabel}>PREVIEW ONLY</Text>
    </View>
  );
}

// ========================================
// RECEIPT SETTINGS MODAL
// ========================================

export default function ReceiptSettingsModal({
  visible,
  receipt,
  shop,
  profile,
  onClose,
  onSubmit,
}: ReceiptSettingsModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Form state.

  const [values, setValues] = useState<ReceiptFormValues>(() =>
    toReceiptFormValues(receipt),
  );

  const [errors, setErrors] = useState<ReceiptFormErrors>({});

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  // Preserve the original settings
  // while the user is editing.

  const originalReceiptRef = useRef(receipt);

  const wasVisibleRef = useRef(false);

  const busyRef = useRef(false);

  // Reset the form whenever
  // the modal opens.

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      originalReceiptRef.current = receipt;

      setValues(toReceiptFormValues(receipt));

      setErrors({});

      setSubmitError(null);

      setSaving(false);

      busyRef.current = false;
    }

    wasVisibleRef.current = visible;
  }, [visible, receipt]);

  // Detect unsaved changes.

  const changed = hasReceiptChanges(values, originalReceiptRef.current);

  // ========================================
  // FORM HANDLERS
  // ========================================

  const handleToggle = (
    field: Exclude<keyof ReceiptFormValues, "footerMessage">,
    value: boolean,
  ) => {
    if (busyRef.current) {
      return;
    }

    setValues((current) => ({
      ...current,

      [field]: value,
    }));

    setErrors((current) => ({
      ...current,

      [field]: undefined,
    }));

    setSubmitError(null);
  };

  // Update the footer message.

  const handleFooterChange = (footerMessage: string) => {
    if (busyRef.current) {
      return;
    }

    setValues((current) => ({
      ...current,

      footerMessage,
    }));

    setErrors((current) => ({
      ...current,

      footerMessage: undefined,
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
      "Your unsaved receipt settings will be lost.",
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

  // Validate and save receipt settings.

  const handleSave = async () => {
    if (busyRef.current || !changed) {
      return;
    }

    const validationErrors = validateReceiptForm(values);

    setErrors(validationErrors);

    setSubmitError(null);

    if (hasReceiptFormErrors(validationErrors)) {
      return;
    }

    busyRef.current = true;

    setSaving(true);

    try {
      const updates = toReceiptSettingsUpdate(values);

      await onSubmit(updates);

      originalReceiptRef.current = {
        ...originalReceiptRef.current,

        ...updates,
      };

      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save receipt settings. Please try again.",
      );
    } finally {
      busyRef.current = false;

      setSaving(false);
    }
  };

  // Check whether enabled information
  // is missing from the shop profile.

  const missingDetails: string[] = [];

  if (values.showShopAddress && !shop.address.trim()) {
    missingDetails.push("shop address");
  }

  if (values.showContactNumber && !shop.contactNumber.trim()) {
    missingDetails.push("contact number");
  }

  if (values.showShopEmail && !shop.email.trim()) {
    missingDetails.push("shop email");
  }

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
                    Receipt settings
                  </Text>

                  <Text style={styles.subtitle}>
                    Customize what appears on your receipts.
                  </Text>
                </View>

                <Pressable
                  onPress={handleRequestClose}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Close receipt settings"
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

              {/* Receipt illustration */}

              <View style={styles.illustration}>
                <View style={styles.receiptIcon}>
                  <Receipt size={36} color={Colors.primary} />
                </View>

                <Text style={styles.illustrationTitle}>
                  Make every receipt yours
                </Text>

                <Text style={styles.illustrationSubtitle}>
                  Personalize your customer receipts.
                </Text>
              </View>

              {/* Receipt visibility switches */}

              <SettingsSection
                title="Receipt information"
                footer="Only enabled and available information will appear on receipts."
              >
                <SettingsToggle
                  title="Show shop address"
                  description="Display your business location"
                  icon={<MapPin size={20} color={Colors.primary} />}
                  value={values.showShopAddress}
                  onValueChange={(value) =>
                    handleToggle("showShopAddress", value)
                  }
                  disabled={saving}
                  showDivider
                />

                <SettingsToggle
                  title="Show contact number"
                  description="Display your business phone number"
                  icon={<Phone size={20} color={Colors.primary} />}
                  value={values.showContactNumber}
                  onValueChange={(value) =>
                    handleToggle("showContactNumber", value)
                  }
                  disabled={saving}
                  showDivider
                />

                <SettingsToggle
                  title="Show shop email"
                  description="Display your business email"
                  icon={<Mail size={20} color={Colors.primary} />}
                  value={values.showShopEmail}
                  onValueChange={(value) =>
                    handleToggle("showShopEmail", value)
                  }
                  disabled={saving}
                  showDivider
                />

                <SettingsToggle
                  title="Show seller name"
                  description="Display your profile name"
                  icon={<User size={20} color={Colors.primary} />}
                  value={values.showSellerName}
                  onValueChange={(value) =>
                    handleToggle("showSellerName", value)
                  }
                  disabled={saving}
                />
              </SettingsSection>

              {/* Missing business information */}

              {missingDetails.length > 0 ? (
                <View style={styles.infoCard}>
                  <Info size={20} color={Colors.primary} />

                  <View style={styles.infoContent}>
                    <Text style={styles.infoTitle}>
                      Missing shop information
                    </Text>

                    <Text style={styles.infoText}>
                      Add your {missingDetails.join(", ")} in Shop details to
                      display this information on receipts.
                    </Text>

                    <Text style={styles.infoText}>
                      You can still save your receipt preferences.
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Receipt footer editor */}

              <View style={styles.footerSection}>
                <Text style={styles.sectionTitle}>Receipt footer message</Text>

                <Text style={styles.helperText}>
                  Add a thank-you message or short note for your customers.
                </Text>

                <TextInput
                  style={[
                    styles.footerInput,

                    errors.footerMessage && styles.inputError,

                    saving && styles.disabledInput,
                  ]}
                  value={values.footerMessage}
                  onChangeText={handleFooterChange}
                  placeholder="Enter your receipt message"
                  placeholderTextColor={Colors.placeholder}
                  multiline
                  textAlignVertical="top"
                  maxLength={RECEIPT_LIMITS.maxFooterLength}
                  editable={!saving}
                  accessibilityLabel="Receipt footer message"
                  autoCapitalize="sentences"
                />

                <View style={styles.footerMeta}>
                  <Text style={styles.optionalLabel}>Optional</Text>

                  <Text style={styles.characterCount}>
                    {values.footerMessage.length}/
                    {RECEIPT_LIMITS.maxFooterLength}
                  </Text>
                </View>

                {errors.footerMessage ? (
                  <Text style={styles.fieldError}>{errors.footerMessage}</Text>
                ) : null}
              </View>

              {/* Live receipt preview */}

              <View style={styles.previewSection}>
                <Text style={styles.sectionTitle}>Live receipt preview</Text>

                <Text style={styles.helperText}>
                  See how your receipt looks before saving your changes.
                </Text>

                <ReceiptPreview values={values} shop={shop} profile={profile} />

                <Text style={styles.previewDisclaimer}>
                  This preview uses sample products and does not create a
                  transaction.
                </Text>
              </View>

              {/* Privacy reminder */}

              <View style={styles.infoCard}>
                <Info size={20} color={Colors.primary} />

                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>
                    Customer-visible information
                  </Text>

                  <Text style={styles.infoText}>
                    Only enable information that you are comfortable sharing
                    with customers.
                  </Text>
                </View>
              </View>

              {/* Submission error */}

              {submitError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorTitle}>
                    Unable to save receipt settings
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

  receiptIcon: {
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

  sectionTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  helperText: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  footerSection: {
    gap: Spacing.sm,
  },

  footerInput: {
    minHeight: 112,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: Typography.size.md,
    color: Colors.text,
    lineHeight: Typography.lineHeight.normal,
  },

  inputError: {
    borderColor: Colors.error,
  },

  disabledInput: {
    backgroundColor: Colors.surface,
  },

  footerMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  optionalLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
  },

  characterCount: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
  },

  fieldError: {
    fontSize: Typography.size.sm,
    color: Colors.error,
  },

  // Live receipt preview styles.

  previewSection: {
    gap: Spacing.sm,
  },

  previewCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
  },

  previewHeader: {
    alignItems: "center",
    gap: Spacing.xxs,
  },

  previewBrand: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    marginBottom: Spacing.xs,
  },

  previewShopName: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  previewMeta: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  previewDivider: {
    borderTopWidth: 1,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },

  previewTransaction: {
    alignItems: "center",
    gap: Spacing.xxs,
  },

  previewReceiptTitle: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    letterSpacing: 0.8,
  },

  previewItems: {
    gap: Spacing.md,
  },

  previewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  previewItemDetails: {
    flex: 1,
    minWidth: 80,
    gap: Spacing.xxs,
  },

  previewItemName: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
  },

  previewItemMeta: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  previewRowLabel: {
    flex: 1,
    minWidth: 80,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  previewRowAmount: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
    fontVariant: ["tabular-nums"],
    textAlign: "right",
  },

  previewSummary: {
    gap: Spacing.sm,
  },

  previewTotalLabel: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  previewTotalAmount: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  previewFooter: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  previewSampleLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    fontWeight: Typography.weight.medium,
    textAlign: "center",
    letterSpacing: 1,
  },

  previewDisclaimer: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  // Information and error styles.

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

  pressed: {
    opacity: 0.7,
  },

  disabled: {
    opacity: 0.5,
  },
});
