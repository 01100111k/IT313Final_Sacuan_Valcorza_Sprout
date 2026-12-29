import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Info, TrendingDown, TrendingUp, Wallet } from "lucide-react-native";

import type { ReportInventorySummary } from "../types/report";

import { formatCurrency } from "../utils/formatCurrency";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type InventoryValuationCardProps = {
  inventory: ReportInventorySummary;
};

export default function InventoryValuationCard({
  inventory,
}: InventoryValuationCardProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Calculate the potential gross profit
  // using the value of remaining stock.

  const potentialProfit =
    (Math.round(inventory.inventoryRetailValue * 100) -
      Math.round(inventory.inventoryCostValue * 100)) /
    100;

  const hasLoss = potentialProfit < 0;

  const profitColor = hasLoss
    ? Colors.error
    : potentialProfit > 0
      ? Colors.primary
      : Colors.darkGreen;

  return (
    <View style={styles.container}>
      {/* Card header */}

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Inventory value</Text>

          <Text style={styles.subtitle}>
            Estimated value of remaining stock
          </Text>
        </View>

        <View style={styles.iconContainer}>
          <Wallet size={20} color={Colors.primary} />
        </View>
      </View>

      {/* Inventory cost value */}

      <View style={[styles.valueRow, compact && styles.compactValueRow]}>
        <View style={styles.valueContent}>
          <Text style={styles.valueLabel}>Total cost value</Text>

          <Text style={styles.valueDescription}>
            Cost of remaining products
          </Text>
        </View>

        <Text style={styles.amount}>
          {formatCurrency(inventory.inventoryCostValue)}
        </Text>
      </View>

      <View style={styles.divider} />

      {/* Inventory retail value */}

      <View style={[styles.valueRow, compact && styles.compactValueRow]}>
        <View style={styles.valueContent}>
          <Text style={styles.valueLabel}>Total retail value</Text>

          <Text style={styles.valueDescription}>Expected sales value</Text>
        </View>

        <Text style={styles.amount}>
          {formatCurrency(inventory.inventoryRetailValue)}
        </Text>
      </View>

      {/* Potential gross profit */}

      <View style={[styles.profitCard, hasLoss && styles.lossCard]}>
        <View style={styles.profitHeader}>
          <Text
            style={[
              styles.profitLabel,

              {
                color: profitColor,
              },
            ]}
          >
            Potential gross profit
          </Text>

          {hasLoss ? (
            <TrendingDown size={20} color={profitColor} />
          ) : (
            <TrendingUp size={20} color={profitColor} />
          )}
        </View>

        <Text
          style={[
            styles.profitAmount,

            {
              color: profitColor,
            },
          ]}
        >
          {formatCurrency(potentialProfit)}
        </Text>

        <Text style={styles.profitDescription}>
          {inventory.totalStock > 0
            ? "If all remaining stock is sold at its current selling price."
            : "No remaining stock to calculate potential profit."}
        </Text>
      </View>

      {/* Important valuation information */}

      <View style={styles.infoRow}>
        <Info size={15} color={Colors.textMuted} />

        <Text style={styles.infoText}>
          Inventory valuation is an estimate based on current product prices and
          quantities. It is not earned profit.
        </Text>
      </View>
    </View>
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

    gap: Spacing.md,
  },

  header: {
    flexDirection: "row",

    alignItems: "center",

    gap: Spacing.sm,
  },

  headerContent: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  iconContainer: {
    width: 36,

    height: 36,

    borderRadius: Radius.md,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",
  },

  valueRow: {
    flexDirection: "row",

    flexWrap: "wrap",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.sm,
  },

  compactValueRow: {
    flexDirection: "column",

    alignItems: "stretch",
  },

  valueContent: {
    flexGrow: 1,

    flexShrink: 1,

    flexBasis: 120,

    gap: Spacing.xxs,
  },

  valueLabel: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.medium,

    color: Colors.darkGreen,
  },

  valueDescription: {
    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    lineHeight: Typography.lineHeight.tight,
  },

  amount: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,

    fontVariant: ["tabular-nums"],

    flexShrink: 1,
  },

  divider: {
    height: 1,

    backgroundColor: Colors.border,
  },

  profitCard: {
    backgroundColor: Colors.primaryLight,

    borderRadius: Radius.lg,

    padding: Spacing.md,

    gap: Spacing.xs,
  },

  lossCard: {
    backgroundColor: Colors.errorLight,
  },

  profitHeader: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.sm,
  },

  profitLabel: {
    flex: 1,

    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,
  },

  profitAmount: {
    fontSize: Typography.size.xxl,

    fontWeight: Typography.weight.bold,

    fontVariant: ["tabular-nums"],
  },

  profitDescription: {
    fontSize: Typography.size.xs,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  infoRow: {
    flexDirection: "row",

    alignItems: "flex-start",

    gap: Spacing.xs,
  },

  infoText: {
    flex: 1,

    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    lineHeight: Typography.lineHeight.tight,
  },
});
