import { useCallback, useEffect, useMemo, useState } from "react";

import { AppState } from "react-native";

import { useBusiness } from "@/context/BusinessContext";

import type { ReportData, ReportPeriod } from "@/types/report";

import {
    canNavigateNext,
    getLocalDateKey,
    getNextReportDate,
    getPreviousReportDate,
    getReportDateRange,
    isCurrentReportPeriod,
    isValidDate,
} from "@/utils/reportDates";

import {
    calculateCategoryPerformance,
    calculateInventorySummary,
    calculateProductPerformance,
    calculateReportSummary,
    filterSalesByDateRange,
    groupTransactionsByDate,
} from "@/utils/reportCalculations";

import {
    generateReportChartData,
    getHighestSalesPoint,
} from "@/utils/reportChart";

// Optional initial report settings.

type UseReportsOptions = {
  initialPeriod?: ReportPeriod;
  initialDate?: Date;
};

// Main reusable reports hook.

export function useReports(options: UseReportsOptions = {}) {
  const { initialPeriod = "daily", initialDate } = options;

  // Retrieve actual business data.

  const { products, sales, loading, storageError, reload } = useBusiness();

  // Selected reporting period.

  const [period, setPeriod] = useState<ReportPeriod>(initialPeriod);

  // Current reference date.

  const [referenceDate, setReferenceDate] = useState(() => new Date());

  // Selected report date.

  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const now = new Date();

    if (initialDate && isValidDate(initialDate)) {
      return initialDate.getTime() <= now.getTime()
        ? new Date(initialDate)
        : now;
    }

    return now;
  });

  // Refresh the reference date when
  // the app returns to the foreground.
  //
  // Also check for a calendar-day change
  // while the app remains open.

  useEffect(() => {
    const refreshReferenceDate = () => {
      const now = new Date();

      setReferenceDate((previous) => {
        const previousKey = getLocalDateKey(previous);

        const currentKey = getLocalDateKey(now);

        if (previousKey === currentKey) {
          return previous;
        }

        return now;
      });
    };

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshReferenceDate();
      }
    });

    const interval = setInterval(refreshReferenceDate, 60000);

    return () => {
      subscription.remove();
      clearInterval(interval);
    };
  }, []);

  // Generate the selected date range.

  const dateRange = useMemo(() => {
    return getReportDateRange(period, selectedDate, referenceDate);
  }, [period, selectedDate, referenceDate]);

  // Filter actual saved transactions.

  const transactions = useMemo(() => {
    return filterSalesByDateRange(sales, dateRange);
  }, [sales, dateRange]);

  // Calculate financial statistics.

  const summary = useMemo(() => {
    return calculateReportSummary(transactions);
  }, [transactions]);

  // Calculate current inventory statistics.

  const inventory = useMemo(() => {
    return calculateInventorySummary(products);
  }, [products]);

  // Generate sales chart information.

  const chart = useMemo(() => {
    return generateReportChartData(transactions, dateRange);
  }, [transactions, dateRange]);

  // Calculate individual product performance.

  const productPerformance = useMemo(() => {
    return calculateProductPerformance(transactions);
  }, [transactions]);

  // Calculate category performance.

  const categoryPerformance = useMemo(() => {
    return calculateCategoryPerformance(transactions);
  }, [transactions]);

  // Group transactions by date.

  const transactionGroups = useMemo(() => {
    return groupTransactionsByDate(transactions, referenceDate);
  }, [transactions, referenceDate]);

  // Get the best-selling product.

  const bestSellingProduct = useMemo(() => {
    return productPerformance[0] ?? null;
  }, [productPerformance]);

  // Get the most profitable product.

  const mostProfitableProduct = useMemo(() => {
    if (productPerformance.length === 0) {
      return null;
    }

    return productPerformance.reduce((highest, current) =>
      current.grossProfit > highest.grossProfit ? current : highest,
    );
  }, [productPerformance]);

  // Get the highest sales interval.

  const highestSalesPoint = useMemo(() => {
    return getHighestSalesPoint(chart.points);
  }, [chart.points]);

  // Determine whether the selected period
  // is the current reporting period.

  const isCurrentPeriod = useMemo(() => {
    return isCurrentReportPeriod(period, selectedDate, referenceDate);
  }, [period, selectedDate, referenceDate]);

  // Determine whether the Next button
  // should be enabled.

  const canGoNext = useMemo(() => {
    return canNavigateNext(period, selectedDate, referenceDate);
  }, [period, selectedDate, referenceDate]);

  // Change the reporting period.
  //
  // Return to the current date whenever
  // the user selects another period.

  const changePeriod = useCallback(
    (nextPeriod: ReportPeriod) => {
      if (nextPeriod === period) {
        return;
      }

      const now = new Date();

      setPeriod(nextPeriod);
      setSelectedDate(now);
      setReferenceDate(now);
    },
    [period],
  );

  // Navigate to the previous period.

  const goToPreviousPeriod = useCallback(() => {
    setSelectedDate((previous) => getPreviousReportDate(period, previous));
  }, [period]);

  // Navigate to the next period.
  //
  // Future reporting periods are prevented.

  const goToNextPeriod = useCallback(() => {
    const now = new Date();

    setReferenceDate(now);

    setSelectedDate((previous) => getNextReportDate(period, previous, now));
  }, [period]);

  // Return to the current reporting period.

  const goToCurrentPeriod = useCallback(() => {
    const now = new Date();

    setReferenceDate(now);
    setSelectedDate(now);
  }, []);

  // Select a specific calendar date.

  const selectDate = useCallback((date: Date) => {
    if (!isValidDate(date)) {
      return;
    }

    const now = new Date();

    setReferenceDate(now);

    const safeDate = date.getTime() > now.getTime() ? now : new Date(date);

    setSelectedDate(safeDate);
  }, []);

  // Reset reports to today's daily report.

  const resetReports = useCallback(() => {
    const now = new Date();

    setPeriod("daily");
    setSelectedDate(now);
    setReferenceDate(now);
  }, []);

  // Determine whether the selected period
  // contains any completed transactions.

  const hasSales = transactions.length > 0;

  // Determine whether inventory exists.

  const hasProducts = products.length > 0;

  // Combine all report information.

  const report = useMemo<ReportData>(
    () => ({
      period,

      dateRange,

      summary,

      inventory,

      chart,

      transactions,

      transactionGroups,

      productPerformance,

      categoryPerformance,
    }),
    [
      period,
      dateRange,
      summary,
      inventory,
      chart,
      transactions,
      transactionGroups,
      productPerformance,
      categoryPerformance,
    ],
  );

  // Expose report data and navigation actions.

  return {
    // Application state.

    loading,
    storageError,
    reload,
    hasSales,
    hasProducts,

    // Report selection.

    period,
    selectedDate,
    dateRange,
    isCurrentPeriod,
    canGoNext,

    // Report information.

    report,
    summary,
    inventory,
    chart,
    transactions,
    transactionGroups,
    productPerformance,
    categoryPerformance,

    // Performance highlights.

    bestSellingProduct,
    mostProfitableProduct,
    highestSalesPoint,

    // Navigation actions.

    changePeriod,
    goToPreviousPeriod,
    goToNextPeriod,
    goToCurrentPeriod,
    selectDate,
    resetReports,
  };
}

export default useReports;
