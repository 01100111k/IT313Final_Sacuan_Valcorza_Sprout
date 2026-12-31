import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
    Banknote,
    CircleCheck,
    Info,
    Receipt,
    Share2,
    ShoppingBag,
    TrendingUp,
    X,
} from "lucide-react-native";

import Button from "@/components/Button";
import ProductAvatar from "@/components/ProductAvatar";

import type { Sale } from "@/types/sale";

import {
    formatPaymentMethod,
    formatTransactionDateTime,
    formatTransactionItemCount,
    formatTransactionReference,
    getTransactionGrossProfit,
    getTransactionProfitMargin,
} from "@/utils/transactionHistory";

import { formatCurrency } from "@/utils/formatCurrency";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type TransactionDetailsModalProps = {
  visible: boolean;

  sale: Sale | null;

  onClose: () => void;

  onViewReceipt?: (sale: Sale) => void;

  onShareReceipt?: (sale: Sale) => void;

  sharing?: boolean;
};

// Reusable information row.

type DetailRowProps = {
  label: string;

  value: string;

  color?: string;

  emphasized?: boolean;

  compact?: boolean;
};

function DetailRow({
  label,
  value,
  color = Colors.darkGreen,
  emphasized = false,
  compact = false,
}: DetailRowProps) {
  return (
    <View style={[styles.detailRow, compact && styles.compactDetailRow]}>
      <Text style={styles.detailLabel}>{label}</Text>

      <Text
        style={[
          styles.detailValue,

          {
            color,
          },

          emphasized && styles.emphasizedValue,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export default function TransactionDetailsModal({
  visible,
  sale,
  onClose,
  onViewReceipt,
  onShareReceipt,
  sharing = false,
}: TransactionDetailsModalProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  if (!sale) {
    return null;
  }

  // Original recorded transaction information.

  const reference = formatTransactionReference(sale.id);

  const dateTime = formatTransactionDateTime(sale.createdAt);

  const grossProfit = getTransactionGrossProfit(sale);

  const profitMargin = getTransactionProfitMargin(sale);

  const profitColor =
    grossProfit < 0
      ? Colors.error
      : grossProfit > 0
        ? Colors.success
        : Colors.darkGreen;

  const marginColor =
    profitMargin < 0
      ? Colors.error
      : profitMargin > 0
        ? Colors.success
        : Colors.darkGreen;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={styles.container}
        edges={["top", "bottom", "left", "right"]}
      >
        {/* Modal header */}

        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Sale details</Text>

            <Text style={styles.headerSubtitle}>Completed transaction</Text>
          </View>

          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close sale details"
          >
            <X size={24} color={Colors.darkGreen} />
          </Pressable>
        </View>

        {/* Scrollable transaction information */}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,

            compact && styles.compactContent,
          ]}
        >
          {/* Completed transaction summary */}

          <View style={styles.summaryCard}>
            <View style={styles.successIcon}>
              <CircleCheck size={36} color={Colors.primary} />
            </View>

            <Text style={styles.successLabel}>Completed sale</Text>

            <Text
              style={[styles.totalAmount, compact && styles.compactTotalAmount]}
            >
              {formatCurrency(sale.totalAmount)}
            </Text>

            <Text style={styles.dateTime}>{dateTime}</Text>

            <Text style={styles.reference}>{reference}</Text>
          </View>

          {/* Purchased items */}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <ShoppingBag size={20} color={Colors.primary} />

                <Text style={styles.sectionTitle}>Purchased items</Text>
              </View>

              <Text style={styles.itemCount}>
                {formatTransactionItemCount(sale.totalItems)}
              </Text>
            </View>

            {sale.items.map((item, index) => (
              <View
                key={`${item.productId}-${index}`}
                style={styles.itemWrapper}
              >
                {index > 0 && <View style={styles.divider} />}

                <View style={styles.itemRow}>
                  <ProductAvatar
                    name={item.productName}
                    category={item.category}
                    imageUri={null}
                    size={44}
                  />

                  <View style={styles.itemContent}>
                    <Text style={styles.itemName}>{item.productName}</Text>

                    <Text style={styles.itemDescription}>
                      {item.quantity.toLocaleString()}
                      {" × "}
                      {formatCurrency(item.sellingPrice)}
                    </Text>

                    {item.category && (
                      <Text style={styles.itemCategory}>{item.category}</Text>
                    )}
                  </View>

                  {!compact && (
                    <Text style={styles.itemAmount}>
                      {formatCurrency(item.subtotal)}
                    </Text>
                  )}
                </View>

                {compact && (
                  <View style={styles.compactItemAmount}>
                    <Text style={styles.detailLabel}>Subtotal</Text>

                    <Text style={styles.itemAmount}>
                      {formatCurrency(item.subtotal)}
                    </Text>
                  </View>
                )}
              </View>
            ))}

            <View style={styles.divider} />

            <DetailRow
              label="Total"
              value={formatCurrency(sale.totalAmount)}
              emphasized
              compact={compact}
            />
          </View>

          {/* Payment information */}

          <View style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <Banknote size={20} color={Colors.primary} />

              <Text style={styles.sectionTitle}>Payment details</Text>
            </View>

            <DetailRow
              label="Payment method"
              value={formatPaymentMethod(sale.paymentMethod)}
              compact={compact}
            />

            <View style={styles.divider} />

            <DetailRow
              label="Total amount"
              value={formatCurrency(sale.totalAmount)}
              emphasized
              compact={compact}
            />

            <View style={styles.divider} />

            <DetailRow
              label="Cash received"
              value={formatCurrency(sale.cashReceived)}
              compact={compact}
            />

            <View style={styles.divider} />

            <DetailRow
              label="Change"
              value={formatCurrency(sale.change)}
              color={Colors.primary}
              emphasized
              compact={compact}
            />
          </View>

          {/* Seller financial information */}

          <View style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <TrendingUp size={20} color={Colors.primary} />

              <Text style={styles.sectionTitle}>Financial details</Text>
            </View>

            <DetailRow
              label="Product costs"
              value={formatCurrency(sale.totalCost)}
              compact={compact}
            />

            <View style={styles.divider} />

            <DetailRow
              label="Gross profit"
              value={formatCurrency(grossProfit)}
              color={profitColor}
              emphasized
              compact={compact}
            />

            <View style={styles.divider} />

            <DetailRow
              label="Profit margin"
              value={`${profitMargin.toFixed(2)}%`}
              color={marginColor}
              emphasized
              compact={compact}
            />

            <View style={styles.infoContainer}>
              <Info size={16} color={Colors.primary} />

              <Text style={styles.infoText}>
                Financial information is for the seller only and is not included
                in customer receipts.
              </Text>
            </View>
          </View>

          {/* Receipt actions */}

          <View style={styles.actions}>
            <Button
              title="View receipt"
              disabled={!onViewReceipt || sharing}
              onPress={() => {
                onViewReceipt?.(sale);
              }}
              icon={<Receipt size={20} color={Colors.white} />}
            />

            <Button
              title="Share receipt"
              variant="outline"
              disabled={!onShareReceipt || sharing}
              loading={sharing}
              onPress={() => {
                onShareReceipt?.(sale);
              }}
              icon={<Share2 size={20} color={Colors.primary} />}
            />

            <Button title="Close" variant="text" onPress={onClose} />
          </View>

          <Text style={styles.footer}>
            This transaction reflects the original recorded sale information.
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

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  headerTitle: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  headerSubtitle: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    padding: Spacing.screenPadding,
    gap: Spacing.md,
  },

  compactContent: {
    padding: Spacing.md,
  },

  summaryCard: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.xs,
  },

  successIcon: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },

  successLabel: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.success,
    textAlign: "center",
  },

  totalAmount: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },

  compactTotalAmount: {
    fontSize: Typography.size.xxxl,
  },

  dateTime: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  reference: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },

  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.xs,
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    gap: Spacing.xs,
  },

  sectionTitle: {
    flexShrink: 1,
    fontSize: Typography.size.base,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  itemCount: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  itemWrapper: {
    gap: Spacing.sm,
  },

  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },

  itemContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  itemName: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  itemDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
  },

  itemCategory: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
  },

  itemAmount: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
    maxWidth: "45%",
  },

  compactItemAmount: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.xs,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },

  detailRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.xs,
  },

  compactDetailRow: {
    flexDirection: "column",
    alignItems: "flex-start",
  },

  detailLabel: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    flexShrink: 1,
  },

  detailValue: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.medium,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
  },

  emphasizedValue: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
  },

  infoContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },

  infoText: {
    flex: 1,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  actions: {
    gap: Spacing.sm,
  },

  footer: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
    paddingVertical: Spacing.sm,
  },
});
