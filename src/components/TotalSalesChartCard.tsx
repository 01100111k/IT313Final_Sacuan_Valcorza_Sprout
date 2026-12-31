import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { ChartNoAxesColumn } from "lucide-react-native";

import SalesBarChart from "@/components/SalesBarChart";

import type {
    ReportChartData,
    ReportDateRange,
    ReportSummary,
} from "@/types/report";

import { formatCurrency } from "@/utils/formatCurrency";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type TotalSalesChartCardProps = {
  summary: ReportSummary;

  chart: ReportChartData;

  dateRange: ReportDateRange;
};

export default function TotalSalesChartCard({
  summary,
  chart,
  dateRange,
}: TotalSalesChartCardProps) {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      {/* Total sales header */}

      <View style={styles.header}>
        <Text style={styles.label}>Total sales</Text>

        <View style={styles.iconContainer}>
          <ChartNoAxesColumn size={22} color={Colors.white} />
        </View>
      </View>

      {/* Actual total sales amount */}

      <Text style={[styles.amount, compact && styles.compactAmount]}>
        {formatCurrency(summary.totalSales)}
      </Text>

      {/* Selected reporting period */}

      <Text style={styles.periodLabel}>{dateRange.label}</Text>

      {/* Interactive sales chart */}

      <View style={styles.chartContainer}>
        <SalesBarChart
          key={`${dateRange.period}-` + dateRange.startDate.getTime()}
          data={chart}
        />
      </View>

      {/* Additional sales information */}

      <View style={styles.divider} />

      <View style={[styles.summaryRow, compact && styles.compactSummaryRow]}>
        {/* Transaction count */}

        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Transactions</Text>

          <Text style={styles.summaryValue}>
            {summary.transactionCount.toLocaleString()}
          </Text>
        </View>

        {/* Vertical divider */}

        {!compact && <View style={styles.verticalDivider} />}

        {/* Average transaction value */}

        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Average sale</Text>

          <Text style={styles.summaryValue}>
            {formatCurrency(summary.averageTransactionValue)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",

    backgroundColor: Colors.darkGreen,

    borderRadius: Radius.xxl,

    padding: Spacing.lg,

    gap: Spacing.sm,
  },

  compactContainer: {
    padding: Spacing.md,
  },

  header: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "space-between",

    gap: Spacing.sm,
  },

  label: {
    flex: 1,

    fontSize: Typography.size.md,

    fontWeight: Typography.weight.medium,

    color: Colors.primaryLight,
  },

  iconContainer: {
    width: 40,

    height: 40,

    borderRadius: Radius.md,

    backgroundColor: Colors.primary,

    alignItems: "center",

    justifyContent: "center",

    flexShrink: 0,
  },

  amount: {
    fontSize: Typography.size.display,

    fontWeight: Typography.weight.bold,

    color: Colors.white,

    fontVariant: ["tabular-nums"],
  },

  compactAmount: {
    fontSize: Typography.size.xxxl,
  },

  periodLabel: {
    fontSize: Typography.size.sm,

    color: Colors.primaryLight,
  },

  chartContainer: {
    width: "100%",

    marginTop: Spacing.sm,
  },

  divider: {
    height: 1,

    backgroundColor: "#507261",

    marginVertical: Spacing.xs,
  },

  summaryRow: {
    flexDirection: "row",

    alignItems: "stretch",

    gap: Spacing.md,
  },

  compactSummaryRow: {
    flexDirection: "column",
  },

  summaryItem: {
    flex: 1,

    minWidth: 0,

    gap: Spacing.xxs,
  },

  summaryLabel: {
    fontSize: Typography.size.xs,

    color: Colors.primaryLight,
  },

  summaryValue: {
    fontSize: Typography.size.lg,

    fontWeight: Typography.weight.bold,

    color: Colors.white,

    fontVariant: ["tabular-nums"],
  },

  verticalDivider: {
    width: 1,

    backgroundColor: "#507261",
  },
});
