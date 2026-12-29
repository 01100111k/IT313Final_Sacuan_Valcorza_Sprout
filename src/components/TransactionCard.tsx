import {
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { Banknote, ChevronRight, Receipt } from "lucide-react-native";

import type { Sale } from "../types/sale";

import {
    formatPaymentMethod,
    formatTransactionItemCount,
    formatTransactionReference,
    formatTransactionTime,
    getTransactionGrossProfit,
} from "../utils/transactionHistory";

import { formatCurrency } from "../utils/formatCurrency";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type TransactionCardProps = {
  sale: Sale;

  onPress: (sale: Sale) => void;
};

export default function TransactionCard({
  sale,
  onPress,
}: TransactionCardProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Format transaction information.

  const reference = formatTransactionReference(sale.id);

  const time = formatTransactionTime(sale.createdAt);

  const itemCount = formatTransactionItemCount(sale.totalItems);

  const paymentMethod = formatPaymentMethod(sale.paymentMethod);

  const grossProfit = getTransactionGrossProfit(sale);

  const profitColor =
    grossProfit < 0
      ? Colors.error
      : grossProfit > 0
        ? Colors.success
        : Colors.darkGreen;

  return (
    <Pressable
      onPress={() => onPress(sale)}
      accessibilityRole="button"
      accessibilityLabel={
        `Completed sale ${reference}. ` +
        `${time}. ${itemCount}. ` +
        `${formatCurrency(sale.totalAmount)}. ` +
        `${paymentMethod}. ` +
        `Gross profit ${formatCurrency(grossProfit)}.`
      }
      accessibilityHint="Opens transaction details"
      style={({ pressed }) => [
        styles.container,

        pressed && styles.pressedContainer,
      ]}
    >
      {/* Main transaction information */}

      <View style={styles.mainRow}>
        <View style={styles.iconContainer}>
          <Receipt size={22} color={Colors.primary} />
        </View>

        <View style={styles.mainContent}>
          <Text style={styles.title}>Completed sale</Text>

          <Text style={styles.subtitle}>
            {time} · {itemCount}
          </Text>
        </View>

        {!compact && (
          <View style={styles.amountContainer}>
            <Text style={styles.amount}>
              {formatCurrency(sale.totalAmount)}
            </Text>

            <ChevronRight size={18} color={Colors.textMuted} />
          </View>
        )}
      </View>

      {/* Compact amount layout */}

      {compact && (
        <View style={styles.compactAmountRow}>
          <Text style={styles.amount}>{formatCurrency(sale.totalAmount)}</Text>

          <ChevronRight size={18} color={Colors.textMuted} />
        </View>
      )}

      {/* Original transaction reference */}

      <Text style={styles.reference}>{reference}</Text>

      <View style={styles.divider} />

      {/* Payment and profit information */}

      <View style={[styles.footer, compact && styles.compactFooter]}>
        <View style={styles.paymentContainer}>
          <Banknote size={16} color={Colors.primary} />

          <Text style={styles.paymentText}>{paymentMethod}</Text>
        </View>

        <View style={styles.profitContainer}>
          <Text style={styles.profitLabel}>Gross profit</Text>

          <Text
            style={[
              styles.profitValue,

              {
                color: profitColor,
              },
            ]}
          >
            {formatCurrency(grossProfit)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",

    backgroundColor: Colors.white,

    borderWidth: 1,

    borderColor: Colors.border,

    borderRadius: Radius.lg,

    padding: Spacing.md,

    gap: Spacing.sm,
  },

  pressedContainer: {
    backgroundColor: Colors.primaryLight,

    opacity: 0.85,
  },

  mainRow: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.sm,
  },

  iconContainer: {
    width: 44,

    height: 44,

    borderRadius: Radius.md,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",
  },

  mainContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  amountContainer: {
    alignItems: "flex-end",

    flexShrink: 1,

    maxWidth: "45%",

    gap: Spacing.xxs,
  },

  amount: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,

    fontVariant: ["tabular-nums"],
  },

  compactAmountRow: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    flexWrap: "wrap",

    gap: Spacing.xs,
  },

  reference: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    lineHeight: Typography.lineHeight.tight,
  },

  divider: {
    height: 1,

    backgroundColor: Colors.border,
  },

  footer: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    flexWrap: "wrap",

    gap: Spacing.sm,
  },

  compactFooter: {
    flexDirection: "column",

    alignItems: "flex-start",
  },

  paymentContainer: {
    flexDirection: "row",

    alignItems: "center",

    flexShrink: 1,

    gap: Spacing.xxs,
  },

  paymentText: {
    fontSize: Typography.size.xs,

    fontWeight: Typography.weight.medium,

    color: Colors.primary,

    flexShrink: 1,
  },

  profitContainer: {
    flexDirection: "row",

    alignItems: "center",

    flexWrap: "wrap",

    gap: Spacing.xs,
  },

  profitLabel: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,
  },

  profitValue: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,

    fontVariant: ["tabular-nums"],
  },
});
