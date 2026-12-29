import { StyleSheet, Text, View } from "react-native";

import { ChartPie, Package } from "lucide-react-native";

import type { ReportInventorySummary } from "../types/report";

import { Colors } from "../constants/colors";
import { Radius, Spacing } from "../constants/spacing";
import { Typography } from "../constants/typography";

type StockDistributionCardProps = {
  inventory: ReportInventorySummary;
};

export default function StockDistributionCard({
  inventory,
}: StockDistributionCardProps) {
  const total = inventory.totalProducts;

  const getPercentage = (count: number) => {
    return total > 0 ? (count / total) * 100 : 0;
  };

  const segments = [
    {
      id: "healthy",

      label: "Healthy stock",

      count: inventory.inStockCount,

      color: Colors.primary,
    },

    {
      id: "low",

      label: "Low stock",

      count: inventory.lowStockCount,

      color: "#C79556",
    },

    {
      id: "out",

      label: "Out of stock",

      count: inventory.outOfStockCount,

      color: Colors.error,
    },
  ];

  return (
    <View style={styles.container}>
      {/* Card header */}

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Stock distribution</Text>

          <Text style={styles.subtitle}>Current product stock conditions</Text>
        </View>

        <View style={styles.iconContainer}>
          <ChartPie size={20} color={Colors.primary} />
        </View>
      </View>

      {total > 0 ? (
        <>
          {/* Stock distribution bar */}

          <View
            style={styles.distributionBar}
            accessible
            accessibilityLabel={
              `Healthy stock: ${inventory.inStockCount}. ` +
              `Low stock: ${inventory.lowStockCount}. ` +
              `Out of stock: ${inventory.outOfStockCount}.`
            }
          >
            {segments
              .filter((segment) => segment.count > 0)
              .map((segment) => (
                <View
                  key={segment.id}
                  style={[
                    styles.segment,

                    {
                      flex: segment.count,

                      backgroundColor: segment.color,
                    },
                  ]}
                />
              ))}
          </View>

          {/* Stock distribution legend */}

          <View style={styles.legend}>
            {segments.map((segment) => (
              <View key={segment.id} style={styles.legendRow}>
                <View
                  style={[
                    styles.legendDot,

                    {
                      backgroundColor: segment.color,
                    },
                  ]}
                />

                <Text style={styles.legendLabel}>{segment.label}</Text>

                <Text style={styles.legendCount}>
                  {segment.count.toLocaleString()}
                </Text>

                <Text style={styles.legendPercentage}>
                  {getPercentage(segment.count).toFixed(1)}%
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />

          {/* Total products */}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total products</Text>

            <Text style={styles.totalValue}>{total.toLocaleString()}</Text>
          </View>
        </>
      ) : (
        /* Empty inventory state */

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Package size={28} color={Colors.primary} />
          </View>

          <Text style={styles.emptyTitle}>No products yet</Text>

          <Text style={styles.emptyDescription}>
            Add products to see your stock distribution here.
          </Text>
        </View>
      )}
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

  distributionBar: {
    width: "100%",

    height: 12,

    flexDirection: "row",

    backgroundColor: Colors.surface,

    borderRadius: Radius.full,

    overflow: "hidden",
  },

  segment: {
    height: "100%",
  },

  legend: {
    gap: Spacing.sm,
  },

  legendRow: {
    flexDirection: "row",

    alignItems: "center",

    flexWrap: "wrap",

    gap: Spacing.xs,
  },

  legendDot: {
    width: 10,

    height: 10,

    borderRadius: Radius.full,
  },

  legendLabel: {
    flex: 1,

    minWidth: 60,

    fontSize: Typography.size.sm,

    color: Colors.textSecondary,
  },

  legendCount: {
    fontSize: Typography.size.sm,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,

    fontVariant: ["tabular-nums"],
  },

  legendPercentage: {
    minWidth: 48,

    textAlign: "right",

    fontSize: Typography.size.xs,

    color: Colors.textMuted,

    fontVariant: ["tabular-nums"],
  },

  divider: {
    height: 1,

    backgroundColor: Colors.border,
  },

  totalRow: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.sm,
  },

  totalLabel: {
    flex: 1,

    fontSize: Typography.size.sm,

    color: Colors.textSecondary,
  },

  totalValue: {
    fontSize: Typography.size.base,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  emptyContainer: {
    alignItems: "center",

    justifyContent: "center",

    paddingVertical: Spacing.lg,

    gap: Spacing.xs,
  },

  emptyIcon: {
    width: 56,

    height: 56,

    borderRadius: Radius.lg,

    backgroundColor: Colors.primaryLight,

    alignItems: "center",

    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: Typography.size.md,

    fontWeight: Typography.weight.semibold,

    color: Colors.darkGreen,
  },

  emptyDescription: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    textAlign: "center",

    lineHeight: Typography.lineHeight.tight,
  },
});
