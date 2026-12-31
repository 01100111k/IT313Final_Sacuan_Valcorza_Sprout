import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { ArrowLeft, CalendarDays, Receipt } from "lucide-react-native";

import TransactionList from "@/components/TransactionList";

import type { Sale } from "@/types/sale";

import type { ReportDateRange, ReportSummary } from "@/types/report";

import { formatCurrency } from "@/utils/formatCurrency";

import { Colors } from "@/constants/colors";
import { Radius, Spacing } from "@/constants/spacing";
import { Typography } from "@/constants/typography";

type SalesHistoryModalProps = {
  visible: boolean;
  transactions: Sale[];
  summary: ReportSummary;
  dateRange: ReportDateRange;
  onClose: () => void;
  onSelectTransaction: (sale: Sale) => void;
};

export default function SalesHistoryModal({
  visible,
  transactions,
  summary,
  dateRange,
  onClose,
  onSelectTransaction,
}: SalesHistoryModalProps) {
  const { width, fontScale, height } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3 || height < 600;

  const periodLabel =
    dateRange.period.charAt(0).toUpperCase() + dateRange.period.slice(1);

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
        {/* Header */}

        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Back to reports"
          >
            <ArrowLeft size={24} color={Colors.darkGreen} />
          </Pressable>

          <View style={styles.headerContent}>
            <Text style={styles.title}>Sales history</Text>

            <Text style={styles.subtitle}>
              View your completed transactions.
            </Text>
          </View>
        </View>

        <View style={[styles.content, compact && styles.compactContent]}>
          {/* Selected reporting period */}

          <View style={styles.periodCard}>
            <View style={styles.periodIcon}>
              <CalendarDays size={20} color={Colors.primary} />
            </View>

            <View style={styles.periodContent}>
              <Text style={styles.periodLabel}>{periodLabel} report</Text>

              <Text style={styles.periodDate}>{dateRange.label}</Text>
            </View>
          </View>

          {/* Sales summary */}

          <View style={[styles.summaryCard, compact && styles.compactSummary]}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryLabel}>Total sales</Text>

              <Receipt size={22} color={Colors.white} />
            </View>

            <Text style={[styles.totalSales, compact && styles.compactTotal]}>
              {formatCurrency(summary.totalSales)}
            </Text>

            <Text style={styles.transactionCount}>
              {summary.transactionCount.toLocaleString()}{" "}
              {summary.transactionCount === 1 ? "transaction" : "transactions"}
              {" · "}
              {summary.itemsSold.toLocaleString()}{" "}
              {summary.itemsSold === 1 ? "item sold" : "items sold"}
            </Text>
          </View>

          {/* Searchable transaction list */}

          <TransactionList
            transactions={transactions}
            onSelectTransaction={onSelectTransaction}
          />
        </View>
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

  backButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  content: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },

  compactContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    gap: Spacing.xs,
  },

  periodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    gap: Spacing.sm,
  },

  periodIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  periodContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  periodLabel: {
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
  },

  periodDate: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  summaryCard: {
    backgroundColor: Colors.darkGreen,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },

  compactSummary: {
    padding: Spacing.sm,
    gap: Spacing.xxs,
  },

  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.xs,
  },

  summaryLabel: {
    flexShrink: 1,
    fontSize: Typography.size.md,
    color: Colors.primaryLight,
  },

  totalSales: {
    fontSize: Typography.size.display,
    fontWeight: Typography.weight.bold,
    color: Colors.white,
    fontVariant: ["tabular-nums"],
  },

  compactTotal: {
    fontSize: Typography.size.xxl,
  },

  transactionCount: {
    fontSize: Typography.size.sm,
    color: Colors.primaryLight,
    lineHeight: Typography.lineHeight.tight,
  },
});
