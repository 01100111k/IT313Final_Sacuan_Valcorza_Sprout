import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import {
    ChartPie,
    ShoppingBag,
    TrendingDown,
    TrendingUp,
    Wallet,
} from "lucide-react-native";

import ReportMetricCard from "@/components/ReportMetricCard";

import type { ReportMetricVariant } from "@/components/ReportMetricCard";

import type { ReportSummary } from "@/types/report";

import { formatCurrency } from "@/utils/formatCurrency";

import { Colors } from "@/constants/colors";
import { Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type FinancialOverviewProps = {
  summary: ReportSummary;
};

export default function FinancialOverview({ summary }: FinancialOverviewProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Determine gross profit appearance.

  const profitVariant: ReportMetricVariant =
    summary.grossProfit > 0
      ? "success"
      : summary.grossProfit < 0
        ? "error"
        : "default";

  const profitColor = summary.grossProfit < 0 ? Colors.error : Colors.primary;

  // Determine profit margin appearance.

  const marginVariant: ReportMetricVariant =
    summary.profitMargin > 0
      ? "success"
      : summary.profitMargin < 0
        ? "error"
        : "default";

  const marginColor = summary.profitMargin < 0 ? Colors.error : Colors.primary;

  return (
    <View style={styles.container}>
      {/* Section header */}

      <View style={styles.header}>
        <Text style={styles.title}>Financial overview</Text>

        <Text style={styles.subtitle}>
          Understand your business performance.
        </Text>
      </View>

      {/* Financial metric cards */}

      <View style={styles.grid}>
        {/* Gross profit */}

        <ReportMetricCard
          label="Gross profit"
          value={formatCurrency(summary.grossProfit)}
          variant={profitVariant}
          compact={compact}
          helperText="Sales minus product costs"
          icon={
            summary.grossProfit < 0 ? (
              <TrendingDown size={20} color={profitColor} />
            ) : (
              <TrendingUp size={20} color={profitColor} />
            )
          }
        />

        {/* Product costs */}

        <ReportMetricCard
          label="Product costs"
          value={formatCurrency(summary.totalCost)}
          compact={compact}
          helperText="Cost of items sold"
          icon={<Wallet size={20} color={Colors.primary} />}
        />

        {/* Items sold */}

        <ReportMetricCard
          label="Items sold"
          value={summary.itemsSold.toLocaleString()}
          compact={compact}
          helperText="Total units sold"
          icon={<ShoppingBag size={20} color={Colors.primary} />}
        />

        {/* Profit margin */}

        <ReportMetricCard
          label="Profit margin"
          value={`${summary.profitMargin.toFixed(2)}%`}
          variant={marginVariant}
          compact={compact}
          helperText="Gross profit as a percentage of sales"
          icon={<ChartPie size={20} color={marginColor} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",

    gap: Spacing.sm,
  },

  header: {
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.sm,

    color: Colors.textSecondary,

    lineHeight: Typography.lineHeight.tight,
  },

  grid: {
    flexDirection: "row",

    flexWrap: "wrap",

    gap: Spacing.sm,
  },
});
