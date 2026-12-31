import { useEffect, useState } from "react";

import {
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { ArrowLeft, Banknote, CheckCircle, Receipt } from "lucide-react-native";

import Button from "@/components/Button";
import Card from "@/components/Card";

import { CartItem } from "@/types/cart";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import { formatCurrency } from "@/utils/formatCurrency";

import {
    fromCentavos,
    getPaymentPresets,
    parseCashAmount,
    toCentavos,
} from "@/utils/payment";

type CheckoutModalProps = {
  visible: boolean;
  items: CartItem[];
  onClose: () => void;
  onComplete: (cashReceived: number, change: number) => void;
};

export default function CheckoutModal({
  visible,
  items,
  onClose,
  onComplete,
}: CheckoutModalProps) {
  const [cashInput, setCashInput] = useState("");

  useEffect(() => {
    if (visible) {
      setCashInput("");
    }
  }, [visible]);

  const totalItems = items.reduce((total, item) => total + item.quantity, 0);

  const totalCentavos = items.reduce(
    (total, item) =>
      total + toCentavos(item.product.sellingPrice) * item.quantity,
    0,
  );

  const totalAmount = fromCentavos(totalCentavos);

  const cashCentavos = parseCashAmount(cashInput);

  const validPayment =
    items.length > 0 && cashCentavos !== null && cashCentavos >= totalCentavos;

  const changeCentavos =
    cashCentavos === null ? 0 : Math.max(0, cashCentavos - totalCentavos);

  const change = fromCentavos(changeCentavos);

  const paymentPresets = getPaymentPresets(totalAmount);

  const handleCashChange = (value: string) => {
    const cleaned = value.replace(/,/g, ".");

    if (/^\d*(\.\d{0,2})?$/.test(cleaned)) {
      setCashInput(cleaned);
    }
  };

  const handleExactAmount = () => {
    setCashInput(totalAmount.toFixed(2));
    Keyboard.dismiss();
  };

  const handlePreset = (amount: number) => {
    setCashInput(amount.toFixed(2));
    Keyboard.dismiss();
  };

  const handleComplete = () => {
    if (!validPayment || cashCentavos === null) {
      return;
    }

    Keyboard.dismiss();

    onComplete(fromCentavos(cashCentavos), change);
  };

  const handleBack = () => {
    Keyboard.dismiss();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleBack}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.screenContent}>
            {/* Header */}

            <View style={styles.header}>
              <Pressable
                onPress={handleBack}
                accessibilityRole="button"
                accessibilityLabel="Back to cart"
                style={styles.backButton}
              >
                <ArrowLeft size={24} color={Colors.darkGreen} />
              </Pressable>

              <View style={styles.heading}>
                <Text style={styles.title}>Checkout</Text>

                <Text style={styles.subtitle}>
                  Complete your customer's payment.
                </Text>
              </View>
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Total Amount Due */}

              <View style={styles.totalCard}>
                <View style={styles.totalHeader}>
                  <Text style={styles.totalLabel}>Total amount due</Text>

                  <Receipt size={24} color={Colors.white} />
                </View>

                <Text style={styles.totalAmount}>
                  {formatCurrency(totalAmount)}
                </Text>

                <Text style={styles.totalMeta}>
                  {totalItems} {totalItems === 1 ? "item" : "items"} ·{" "}
                  {items.length} {items.length === 1 ? "product" : "products"}
                </Text>
              </View>

              {/* Order Summary */}

              <Card>
                <View style={styles.summaryContent}>
                  <Text style={styles.sectionTitle}>Order summary</Text>

                  {items.map(({ product, quantity }) => (
                    <View key={product.id} style={styles.summaryRow}>
                      <Text style={styles.summaryName}>
                        {quantity} × {product.name}
                      </Text>

                      <Text style={styles.summaryPrice}>
                        {formatCurrency(
                          fromCentavos(
                            toCentavos(product.sellingPrice) * quantity,
                          ),
                        )}
                      </Text>
                    </View>
                  ))}

                  <View style={styles.divider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryTotal}>Total</Text>

                    <Text style={styles.summaryTotal}>
                      {formatCurrency(totalAmount)}
                    </Text>
                  </View>
                </View>
              </Card>

              {/* Payment Method */}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Payment method</Text>

                <View style={styles.paymentMethod}>
                  <Banknote size={24} color={Colors.primary} />

                  <Text style={styles.paymentText}>Cash</Text>

                  <CheckCircle size={22} color={Colors.primary} />
                </View>
              </View>

              {/* Cash Received */}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Cash received</Text>

                <View
                  style={[
                    styles.cashInputContainer,
                    cashInput !== "" && !validPayment && styles.invalidInput,
                  ]}
                >
                  <Text style={styles.currencySymbol}>₱</Text>

                  <TextInput
                    value={cashInput}
                    onChangeText={handleCashChange}
                    placeholder="0.00"
                    placeholderTextColor={Colors.placeholder}
                    keyboardType="decimal-pad"
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                    maxLength={12}
                    accessibilityLabel="Cash received"
                    style={styles.cashInput}
                  />
                </View>

                {/* Quick Payment Presets */}

                <View style={styles.presetContainer}>
                  <Pressable
                    onPress={handleExactAmount}
                    accessibilityRole="button"
                    style={[
                      styles.presetButton,
                      cashCentavos === totalCentavos && styles.activePreset,
                    ]}
                  >
                    <Text style={styles.presetText}>Exact amount</Text>
                  </Pressable>

                  {paymentPresets.map((amount) => (
                    <Pressable
                      key={amount}
                      onPress={() => handlePreset(amount)}
                      accessibilityRole="button"
                      style={[
                        styles.presetButton,
                        cashCentavos === toCentavos(amount) &&
                          styles.activePreset,
                      ]}
                    >
                      <Text style={styles.presetText}>
                        {formatCurrency(amount)}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {cashInput !== "" && !validPayment && (
                  <Text style={styles.errorText}>
                    {cashCentavos === null
                      ? "Enter a valid cash amount."
                      : `Insufficient payment. ${formatCurrency(
                          fromCentavos(totalCentavos - cashCentavos),
                        )} remaining.`}
                  </Text>
                )}
              </View>

              {/* Change */}

              <View style={styles.changeCard}>
                <Text style={styles.changeLabel}>Change</Text>

                <Text style={styles.changeAmount}>
                  {formatCurrency(change)}
                </Text>

                <Text style={styles.changeDescription}>
                  Amount to return to the customer.
                </Text>
              </View>

              {/* Complete Sale */}

              <Button
                title="Complete sale"
                onPress={handleComplete}
                disabled={!validPayment}
                icon={<CheckCircle size={20} color={Colors.white} />}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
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
  },

  backButton: {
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
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },

  totalCard: {
    backgroundColor: Colors.darkGreen,
    borderRadius: Radius.xxl,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },

  totalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },

  totalLabel: {
    flex: 1,
    fontSize: Typography.size.md,
    color: "#DCE8DF",
  },

  totalAmount: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
    fontVariant: ["tabular-nums"],
  },

  totalMeta: {
    fontSize: Typography.size.sm,
    color: "#DCE8DF",
  },

  section: {
    gap: Spacing.sm,
  },

  sectionTitle: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  summaryContent: {
    gap: Spacing.md,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  summaryName: {
    flex: 1,
    minWidth: 100,
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  summaryPrice: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
  },

  summaryTotal: {
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  paymentMethod: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.lg,
    padding: Spacing.md,
  },

  paymentText: {
    flex: 1,
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.semibold,
    color: Colors.primary,
  },

  cashInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },

  invalidInput: {
    borderColor: Colors.error,
  },

  currencySymbol: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  cashInput: {
    flex: 1,
    minWidth: 0,
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
    paddingVertical: Spacing.sm,
  },

  presetContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },

  presetButton: {
    flexGrow: 1,
    minWidth: 120,
    minHeight: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    padding: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },

  activePreset: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },

  presetText: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.primary,
    textAlign: "center",
  },

  errorText: {
    fontSize: Typography.size.sm,
    color: Colors.error,
  },

  changeCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },

  changeLabel: {
    fontSize: Typography.size.md,
    color: Colors.primary,
  },

  changeAmount: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
  },

  changeDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },
});
