import { useRef, useState } from "react";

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
  CircleCheck,
  Download,
  Share2,
  ShoppingCart,
} from "lucide-react-native";

import Button from "@/components/Button";
import Logo from "@/components/Logo";

import { Sale } from "@/types/sale";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

import { formatCurrency } from "@/utils/formatCurrency";

import { useSettings } from "@/hooks/useSettings";
import {
  createReceiptCustomization,
  formatReceiptDate,
  getReceiptInformationLines,
} from "@/utils/receipt";

import { saveReceipt, shareReceipt } from "@/services/receiptService";

type ReceiptModalProps = {
  visible: boolean;
  sale: Sale | null;
  shopName?: string;
  mode?: "cashier" | "history";
  onClose: () => void;
};

type ReceiptAction = "save" | "share" | null;

export default function ReceiptModal({
  visible,
  sale,
  mode = "cashier",
  onClose,
}: ReceiptModalProps) {
  const { shop, receipt, profile, loading, storageError } = useSettings();
  const customization = createReceiptCustomization(shop, receipt, profile);
  const informationLines = getReceiptInformationLines(customization);
  const settingsUnavailable = loading || Boolean(storageError);
  const [action, setAction] = useState<ReceiptAction>(null);

  const busyRef = useRef(false);

  const busy = action !== null;
  const isHistory = mode === "history";

  const handleSave = async () => {
    if (!sale || busyRef.current || settingsUnavailable) return;

    busyRef.current = true;
    setAction("save");

    try {
      const saved = await saveReceipt(sale, customization);

      if (saved) {
        Alert.alert(
          "Receipt saved",
          "Your PDF receipt has been saved successfully.",
        );
      }
    } catch (error) {
      Alert.alert(
        "Unable to save receipt",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      busyRef.current = false;
      setAction(null);
    }
  };

  const handleShare = async () => {
    if (!sale || busyRef.current || settingsUnavailable) return;

    busyRef.current = true;
    setAction("share");

    try {
      await shareReceipt(sale, customization);
    } catch (error) {
      Alert.alert(
        "Unable to share receipt",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      busyRef.current = false;
      setAction(null);
    }
  };

  const handleClose = () => {
    if (busyRef.current) return;

    onClose();
  };

  if (!sale) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        {isHistory && (
          <View style={styles.navigationHeader}>
            <Pressable
              onPress={handleClose}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Back to sale details"
              accessibilityState={{ disabled: busy }}
              style={[styles.backButton, busy && { opacity: 0.5 }]}
            >
              <ArrowLeft size={24} color={Colors.darkGreen} />
            </Pressable>
            <Text style={styles.navigationTitle}>Receipt</Text>
          </View>
        )}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Successful Payment */}

          <View style={styles.successSection}>
            <View style={styles.successIcon}>
              <CircleCheck size={44} color={Colors.primary} strokeWidth={2} />
            </View>

            <Text style={styles.title}>
              {isHistory ? "Completed sale" : "Sale completed!"}
            </Text>

            <Text style={styles.subtitle}>
              {isHistory
                ? "Recorded sale with current receipt settings."
                : "Payment received successfully."}
            </Text>
          </View>

          {/* Digital Receipt */}

          <View style={styles.receiptCard}>
            {/* Receipt Header */}

            <View style={styles.receiptHeader}>
              <Logo size="small" />

              <Text style={styles.shopName}>{customization.shopName}</Text>

              {!settingsUnavailable &&
                informationLines.map((line, index) => (
                  <Text key={index} style={styles.date}>
                    {line}
                  </Text>
                ))}
              {settingsUnavailable && (
                <Text style={styles.date}>
                  Receipt settings unavailable. Please check Settings.
                </Text>
              )}

              <Text style={styles.receiptLabel}>Sales receipt</Text>

              <Text selectable style={styles.reference}>
                {sale.id}
              </Text>

              <Text style={styles.date}>
                {formatReceiptDate(sale.createdAt)}
              </Text>

              <View style={styles.paidBadge}>
                <CircleCheck size={14} color={Colors.primary} />

                <Text style={styles.paidText}>PAID</Text>
              </View>
            </View>

            <View style={styles.dashedDivider} />

            {/* Purchased Products */}

            <View style={styles.tableHeader}>
              <Text style={styles.tableLabel}>ITEM</Text>

              <Text style={styles.tableLabel}>AMOUNT</Text>
            </View>

            {sale.items.map((item) => (
              <View key={item.productId} style={styles.itemRow}>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName}>{item.productName}</Text>

                  <Text style={styles.itemQuantity}>
                    {item.quantity} × {formatCurrency(item.sellingPrice)}
                  </Text>
                </View>

                <Text style={styles.itemAmount}>
                  {formatCurrency(item.subtotal)}
                </Text>
              </View>
            ))}

            <View style={styles.dashedDivider} />

            {/* Payment Summary */}

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total items</Text>

              <Text style={styles.summaryValue}>{sale.totalItems}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>

              <Text style={styles.totalAmount}>
                {formatCurrency(sale.totalAmount)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Payment method</Text>

              <Text style={styles.summaryValue}>{sale.paymentMethod}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Cash received</Text>

              <Text style={styles.summaryValue}>
                {formatCurrency(sale.cashReceived)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.changeLabel}>Change</Text>

              <Text style={styles.changeAmount}>
                {formatCurrency(sale.change)}
              </Text>
            </View>

            <View style={styles.dashedDivider} />

            {/* Receipt Footer */}

            <View style={styles.receiptFooter}>
              {!settingsUnavailable && customization.footerMessage ? (
                <Text style={styles.thankYou}>
                  {customization.footerMessage}
                </Text>
              ) : null}

              <Text style={styles.poweredBy}>Powered by Sprout</Text>
            </View>
          </View>

          {/* Receipt Actions */}

          <View style={styles.actionRow}>
            <View style={styles.actionItem}>
              <Button
                title="Save PDF"
                variant="outline"
                onPress={handleSave}
                loading={action === "save"}
                disabled={busy || settingsUnavailable}
                icon={<Download size={20} color={Colors.primary} />}
              />
            </View>

            <View style={styles.actionItem}>
              <Button
                title="Share receipt"
                variant="outline"
                onPress={handleShare}
                loading={action === "share"}
                disabled={busy || settingsUnavailable}
                icon={<Share2 size={20} color={Colors.primary} />}
              />
            </View>
          </View>

          {/* Start New Sale */}

          <Button
            title={isHistory ? "Back to sale details" : "Start new sale"}
            onPress={handleClose}
            disabled={busy}
            icon={
              isHistory ? (
                <ArrowLeft size={20} color={Colors.white} />
              ) : (
                <ShoppingCart size={20} color={Colors.white} />
              )
            }
          />

          <Text style={styles.footerNote}>
            {isHistory
              ? "Transaction amounts are unchanged. Receipt details use current settings."
              : "Your sale has been recorded and inventory has been updated."}
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  navigationHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  navigationTitle: {
    flex: 1,
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },
  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },

  successSection: {
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
  },

  successIcon: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  receiptCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },

  receiptHeader: {
    alignItems: "center",
    gap: Spacing.xs,
  },

  shopName: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  receiptLabel: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  reference: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  date: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
  },

  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xxs,
    marginTop: Spacing.xs,
  },

  paidText: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    letterSpacing: 1,
  },

  dashedDivider: {
    borderTopWidth: 1,
    borderColor: Colors.disabled,
    borderStyle: "dashed",
    marginVertical: Spacing.xs,
  },

  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },

  tableLabel: {
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.semibold,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },

  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  itemDetails: {
    flex: 1,
    minWidth: 100,
    gap: Spacing.xxs,
  },

  itemName: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  itemQuantity: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  itemAmount: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
    fontVariant: ["tabular-nums"],
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  summaryLabel: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
  },

  summaryValue: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.darkGreen,
  },

  totalLabel: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  totalAmount: {
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
    fontVariant: ["tabular-nums"],
  },

  changeLabel: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  changeAmount: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.primary,
  },

  receiptFooter: {
    alignItems: "center",
    gap: Spacing.xs,
  },

  thankYou: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    color: Colors.primary,
    textAlign: "center",
    lineHeight: 22,
  },

  poweredBy: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
  },

  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },

  actionItem: {
    flex: 1,
    minWidth: 140,
  },

  footerNote: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
});
