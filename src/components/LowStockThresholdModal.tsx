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

import { Info, Minus, Package, Plus, RotateCcw, X } from "lucide-react-native";

import Button from "@/components/Button";
import Input from "@/components/Input";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import type { BusinessSettingsUpdate } from "@/types/settings";

import {
    THRESHOLD_LIMITS,
    type ThresholdFormErrors,
    type ThresholdFormValues,
    formatThresholdLabel,
    hasThresholdChanges,
    hasThresholdFormErrors,
    parseThreshold,
    toThresholdFormValues,
    toThresholdUpdate,
    validateThresholdForm,
} from "@/utils/thresholdValidation";

// ========================================
// MODAL PROPERTIES
// ========================================

type LowStockThresholdModalProps = {
  visible: boolean;

  threshold: number;

  onClose: () => void;

  onSubmit: (updates: BusinessSettingsUpdate) => Promise<void>;
};

// Quick threshold selections.

const THRESHOLD_PRESETS = [3, 5, 10, 15];

// ========================================
// LOW-STOCK THRESHOLD MODAL
// ========================================

export default function LowStockThresholdModal({
  visible,
  threshold,
  onClose,
  onSubmit,
}: LowStockThresholdModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Form state.

  const [values, setValues] = useState<ThresholdFormValues>(() =>
    toThresholdFormValues(threshold),
  );

  const [errors, setErrors] = useState<ThresholdFormErrors>({});

  const [saving, setSaving] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);

  // Preserve the original threshold while editing.

  const originalThresholdRef = useRef(threshold);

  const wasVisibleRef = useRef(false);

  const busyRef = useRef(false);

  // Reset the form whenever the modal opens.

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      originalThresholdRef.current = threshold;

      setValues(toThresholdFormValues(threshold));

      setErrors({});

      setSubmitError(null);

      setSaving(false);

      busyRef.current = false;
    }

    wasVisibleRef.current = visible;
  }, [visible, threshold]);

  // Parse the current input.

  const parsedThreshold = parseThreshold(values.threshold);

  const changed = hasThresholdChanges(values, originalThresholdRef.current);

  const canDecrease =
    !saving &&
    parsedThreshold !== null &&
    parsedThreshold > THRESHOLD_LIMITS.min;

  const canIncrease =
    !saving &&
    parsedThreshold !== null &&
    parsedThreshold < THRESHOLD_LIMITS.max;

  // ========================================
  // FORM HANDLERS
  // ========================================

  // Update the threshold input.

  const handleThresholdChange = (value: string) => {
    if (busyRef.current) {
      return;
    }

    setValues({
      threshold: value,
    });

    setErrors(
      validateThresholdForm({
        threshold: value,
      }),
    );

    setSubmitError(null);
  };

  // Select a predefined threshold.

  const handleSelectPreset = (value: number) => {
    handleThresholdChange(String(value));
  };

  // Decrease the threshold by one unit.

  const handleDecrease = () => {
    if (!canDecrease || parsedThreshold === null) {
      return;
    }

    handleThresholdChange(String(parsedThreshold - 1));
  };

  // Increase the threshold by one unit.

  const handleIncrease = () => {
    if (!canIncrease || parsedThreshold === null) {
      return;
    }

    handleThresholdChange(String(parsedThreshold + 1));
  };

  // Restore the original application default.

  const handleResetDefault = () => {
    handleThresholdChange(String(THRESHOLD_LIMITS.defaultValue));
  };

  // Confirm before discarding unsaved changes.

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
      "Your unsaved threshold changes will be lost.",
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

  // Validate and save the default threshold.

  const handleSave = async () => {
    if (busyRef.current || !changed) {
      return;
    }

    const validationErrors = validateThresholdForm(values);

    setErrors(validationErrors);

    setSubmitError(null);

    if (hasThresholdFormErrors(validationErrors)) {
      return;
    }

    busyRef.current = true;

    setSaving(true);

    try {
      const updates = toThresholdUpdate(values);

      await onSubmit(updates);

      originalThresholdRef.current =
        updates.defaultLowStockThreshold ?? originalThresholdRef.current;

      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save the threshold. Please try again.",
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
                    Low-stock threshold
                  </Text>

                  <Text style={styles.subtitle}>
                    Manage your default inventory threshold.
                  </Text>
                </View>

                <Pressable
                  onPress={handleRequestClose}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Close threshold settings"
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

              {/* Threshold illustration */}

              <View style={styles.illustration}>
                <View style={styles.packageIcon}>
                  <Package size={36} color={Colors.primary} />
                </View>

                <Text style={styles.illustrationTitle}>
                  Stay ahead of low stock
                </Text>

                <Text style={styles.illustrationSubtitle}>
                  Set a default threshold for newly added products.
                </Text>
              </View>

              {/* Threshold editor */}

              <View style={styles.editorCard}>
                <Text style={styles.sectionTitle}>Default threshold</Text>

                <Text style={styles.helperText}>
                  Enter the number of remaining units that should trigger a
                  low-stock condition.
                </Text>

                <Input
                  value={values.threshold}
                  onChangeText={handleThresholdChange}
                  placeholder="Enter threshold"
                  keyboardType="number-pad"
                  returnKeyType="done"
                  editable={!saving}
                  error={errors.threshold}
                  accessibilityLabel="Default low-stock threshold"
                  autoCorrect={false}
                  style={styles.thresholdInput}
                />

                {/* Increment and decrement controls */}

                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={handleDecrease}
                    disabled={!canDecrease}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease threshold by one"
                    accessibilityState={{
                      disabled: !canDecrease,
                    }}
                    style={({ pressed }) => [
                      styles.stepperButton,

                      pressed && styles.pressed,

                      !canDecrease && styles.disabled,
                    ]}
                  >
                    <Minus size={22} color={Colors.primary} />
                  </Pressable>

                  <View style={styles.stepperContent}>
                    <Text style={styles.thresholdValue}>
                      {parsedThreshold === null ? "—" : parsedThreshold}
                    </Text>

                    <Text style={styles.unitLabel}>Stock units</Text>
                  </View>

                  <Pressable
                    onPress={handleIncrease}
                    disabled={!canIncrease}
                    accessibilityRole="button"
                    accessibilityLabel="Increase threshold by one"
                    accessibilityState={{
                      disabled: !canIncrease,
                    }}
                    style={({ pressed }) => [
                      styles.stepperButton,

                      pressed && styles.pressed,

                      !canIncrease && styles.disabled,
                    ]}
                  >
                    <Plus size={22} color={Colors.primary} />
                  </Pressable>
                </View>

                {/* Quick threshold selections */}

                <View style={styles.presetSection}>
                  <Text style={styles.presetTitle}>Quick selections</Text>

                  <View style={styles.presetRow}>
                    {THRESHOLD_PRESETS.map((preset) => {
                      const selected = parsedThreshold === preset;

                      return (
                        <Pressable
                          key={preset}
                          onPress={() => handleSelectPreset(preset)}
                          disabled={saving}
                          accessibilityRole="button"
                          accessibilityLabel={`${preset} units`}
                          accessibilityState={{
                            selected,
                            disabled: saving,
                          }}
                          style={({ pressed }) => [
                            styles.presetButton,

                            compact && styles.compactPreset,

                            selected && styles.selectedPreset,

                            pressed && styles.pressed,

                            saving && styles.disabled,
                          ]}
                        >
                          <Text
                            style={[
                              styles.presetText,

                              selected && styles.selectedPresetText,
                            ]}
                          >
                            {preset}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Reset threshold */}

                <Button
                  title={`Reset to default (${THRESHOLD_LIMITS.defaultValue} units)`}
                  variant="text"
                  icon={<RotateCcw size={16} color={Colors.primary} />}
                  onPress={handleResetDefault}
                  disabled={
                    saving || parsedThreshold === THRESHOLD_LIMITS.defaultValue
                  }
                />
              </View>

              {/* Current saved threshold */}

              <View style={styles.savedCard}>
                <Text style={styles.savedLabel}>Current saved threshold</Text>

                <Text style={styles.savedValue}>
                  {formatThresholdLabel(originalThresholdRef.current)}
                </Text>
              </View>

              {/* Threshold explanation */}

              <View style={styles.infoCard}>
                <Info size={20} color={Colors.primary} />

                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>How it works</Text>

                  {parsedThreshold === null ? (
                    <Text style={styles.infoText}>
                      Enter a valid threshold to see how low-stock conditions
                      are determined.
                    </Text>
                  ) : parsedThreshold === 0 ? (
                    <Text style={styles.infoText}>
                      A threshold of zero means positive stock quantities will
                      not trigger low-stock alerts.
                    </Text>
                  ) : (
                    <Text style={styles.infoText}>
                      Products with positive stock at or below{" "}
                      {formatThresholdLabel(parsedThreshold)} are considered low
                      in stock.
                    </Text>
                  )}

                  <Text style={styles.infoText}>
                    Out-of-stock alerts are controlled separately by your
                    notification preferences.
                  </Text>

                  <Text style={styles.infoText}>
                    Existing products will retain their individual thresholds.
                    This default applies only to newly added products.
                  </Text>
                </View>
              </View>

              {/* Submission error */}

              {submitError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorTitle}>
                    Unable to save threshold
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
                  disabled={saving || !changed || parsedThreshold === null}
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

  // Header styles.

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
    flexShrink: 0,
  },

  // Illustration styles.

  illustration: {
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },

  packageIcon: {
    width: 80,
    height: 80,
    borderRadius: Radius.xxl,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },

  illustrationTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  illustrationSubtitle: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  // Threshold editor styles.

  editorCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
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

  thresholdInput: {
    textAlign: "center",
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.semibold,
    fontVariant: ["tabular-nums"],
  },

  // Stepper styles.

  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },

  stepperButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  stepperContent: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: Spacing.xxs,
  },

  thresholdValue: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    width: "100%",
  },

  unitLabel: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  // Quick selection styles.

  presetSection: {
    gap: Spacing.sm,
  },

  presetTitle: {
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
  },

  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  presetButton: {
    flexGrow: 1,
    flexBasis: 52,
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.sm,
  },

  compactPreset: {
    flexBasis: "40%",
  },

  selectedPreset: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },

  presetText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.textSecondary,
  },

  selectedPresetText: {
    color: Colors.primary,
    fontWeight: Typography.weight.semibold,
  },

  // Current saved threshold.

  savedCard: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },

  savedLabel: {
    flex: 1,
    minWidth: 100,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  savedValue: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    flexShrink: 1,
  },

  // Information styles.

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

  // Error styles.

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

  // Form action styles.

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
