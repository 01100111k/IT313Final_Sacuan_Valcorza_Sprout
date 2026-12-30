import { useState } from "react";

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  ArrowRight,
  Download,
  Receipt,
  TriangleAlert,
} from "lucide-react-native";

import Button from "../../../components/Button";

import ReportPeriodSelector from "../../../components/ReportPeriodSelector";

import ReportDateNavigator from "../../../components/ReportDateNavigator";

import TotalSalesChartCard from "../../../components/TotalSalesChartCard";

import FinancialOverview from "../../../components/FinancialOverview";

import InventoryHealth from "../../../components/InventoryHealth";

import StockDistributionCard from "../../../components/StockDistributionCard";

import InventoryValuationCard from "../../../components/InventoryValuationCard";

import SalesHistoryModal from "../../../components/SalesHistoryModal";

import TransactionDetailsController from "../../../components/TransactionDetailsController";

import ReportExportModal from "../../../components/ReportExportModal";

import useReports from "../../../hooks/useReports";

import { useSettings } from "../../../hooks/useSettings";

import useTransactionDetails from "../../../hooks/useTransactionDetails";

import type { ReportExportData } from "../../../types/reportExport";

import { prepareReportExportData } from "../../../utils/reportExportUtils";

import { Colors } from "../../../constants/colors";

import { Typography } from "../../../constants/typography";

import { Radius, Spacing } from "../../../constants/spacing";

export default function ReportsScreen() {
  const { width, fontScale } = useWindowDimensions();

  const compact = width < 360 || fontScale > 1.3;

  // Sales history state.

  const [historyOpen, setHistoryOpen] = useState(false);

  // Report export state.

  const [exportOpen, setExportOpen] = useState(false);

  const [exportData, setExportData] = useState<ReportExportData | null>(null);

  const transactionController = useTransactionDetails();

  const {
    shopName,
    loading: settingsLoading,
    storageError: settingsError,
  } = useSettings();

  const {
    loading,
    storageError,
    period,
    dateRange,
    report,
    summary,
    inventory,
    chart,
    transactions,
    hasSales,
    isCurrentPeriod,
    canGoNext,
    changePeriod,
    goToPreviousPeriod,
    goToNextPeriod,
    goToCurrentPeriod,
  } = useReports();

  // Open sales history.

  function handleOpenHistory() {
    transactionController.resetTransactionDetails();

    setHistoryOpen(true);
  }

  // Close sales history.

  function handleCloseHistory() {
    if (transactionController.sharing) {
      return;
    }

    transactionController.resetTransactionDetails();

    setHistoryOpen(false);
  }

  // Prepare a snapshot of the selected report
  // before opening the export modal.

  function handleOpenExport() {
    if (loading || storageError || exportOpen) {
      return;
    }

    if (settingsLoading) {
      Alert.alert(
        "Loading settings",
        "Please wait while your shop details are loaded.",
      );
      return;
    }

    if (settingsError) {
      Alert.alert(
        "Shop settings unavailable",
        "Please open Settings and retry loading your saved settings.",
      );
      return;
    }

    const preparedData = prepareReportExportData(report, shopName);

    setExportData(preparedData);

    setExportOpen(true);
  }

  // Close the export modal.

  function handleCloseExport() {
    setExportOpen(false);
    setExportData(null);
  }

  // Loading state.

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />

          <Text style={styles.subtitle}>Loading your reports...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Storage error state.

  if (storageError) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.center}>
          <TriangleAlert size={40} color={Colors.error} />

          <Text style={styles.errorTitle}>Unable to load reports</Text>

          <Text style={styles.errorText}>{storageError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          compact && styles.compactContent,
        ]}
      >
        {/* Screen header */}

        <View style={styles.header}>
          <Text style={styles.title}>Reports</Text>

          <Text style={styles.subtitle}>
            Track how your business is growing.
          </Text>
        </View>

        {/* Reporting period selector */}

        <ReportPeriodSelector period={period} onChange={changePeriod} />

        {/* Date navigation */}

        <ReportDateNavigator
          label={dateRange.label}
          canGoNext={canGoNext}
          isCurrentPeriod={isCurrentPeriod}
          onPrevious={goToPreviousPeriod}
          onNext={goToNextPeriod}
          onCurrent={goToCurrentPeriod}
        />

        {/* Sales chart */}

        <TotalSalesChartCard
          summary={summary}
          chart={chart}
          dateRange={dateRange}
        />

        {/* Financial overview */}

        <FinancialOverview summary={summary} />

        {/* Empty sales state */}

        {!hasSales && (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Receipt size={24} color={Colors.primary} />
            </View>

            <View style={styles.emptyContent}>
              <Text style={styles.emptyTitle}>No sales yet</Text>

              <Text style={styles.emptyDescription}>
                Completed transactions for this period will appear in your
                reports.
              </Text>
            </View>
          </View>
        )}

        {/* Sales history and export actions */}

        <View style={styles.section}>
          <Button
            title="Explore sales"
            onPress={handleOpenHistory}
            icon={<Receipt size={20} color={Colors.white} />}
          />

          <View style={styles.historyNotice}>
            <Text style={styles.historyText}>
              View transactions for this period
            </Text>

            <ArrowRight size={14} color={Colors.textMuted} />
          </View>

          {/* New report export button */}

          <Button
            title="Export report"
            variant="outline"
            onPress={handleOpenExport}
            icon={<Download size={20} color={Colors.primary} />}
          />

          <Text style={styles.exportNotice}>Save or share as PDF or CSV</Text>
        </View>

        <View style={styles.divider} />

        {/* Current inventory health */}

        <InventoryHealth inventory={inventory} />

        {/* Stock distribution */}

        <StockDistributionCard inventory={inventory} />

        {/* Inventory valuation */}

        <InventoryValuationCard inventory={inventory} />

        {/* Footer */}

        <Text style={styles.footer}>
          Grow your small business, one sale at a time.
        </Text>
      </ScrollView>

      {/* Sales history modal */}

      {historyOpen && (
        <SalesHistoryModal
          visible={transactionController.activeView === "none"}
          transactions={transactions}
          summary={summary}
          dateRange={dateRange}
          onClose={handleCloseHistory}
          onSelectTransaction={transactionController.openTransaction}
        />
      )}

      {/* Transaction details and receipts */}

      {historyOpen && (
        <TransactionDetailsController controller={transactionController} />
      )}

      {/* Report export modal */}

      {exportOpen && exportData && (
        <ReportExportModal
          visible={exportOpen}
          data={exportData}
          onClose={handleCloseExport}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: Spacing.screenPadding,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },

  compactContent: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },

  header: {
    gap: Spacing.xxs,
  },

  title: {
    fontSize: Typography.size.xxxl,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
  },

  subtitle: {
    fontSize: Typography.size.md,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  section: {
    gap: Spacing.sm,
  },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.xs,
  },

  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },

  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyContent: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  emptyTitle: {
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.semibold,
    color: Colors.darkGreen,
  },

  emptyDescription: {
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.tight,
  },

  historyNotice: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xxs,
  },

  historyText: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    flexShrink: 1,
  },

  exportNotice: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: Typography.lineHeight.tight,
  },

  errorTitle: {
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.darkGreen,
    textAlign: "center",
  },

  errorText: {
    fontSize: Typography.size.md,
    color: Colors.error,
    textAlign: "center",
  },

  footer: {
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: Spacing.sm,
  },
});

