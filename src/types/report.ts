import type { ProductCategory } from "@/types/product";
import type { Sale } from "@/types/sale";

// Available reporting periods.

export type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly";

// Available chart grouping intervals.

export type ReportInterval = "hour" | "day" | "month";

// Selected report date range.

export type ReportDateRange = {
  startDate: Date;
  endDate: Date;
  label: string;
  period: ReportPeriod;
};

// Financial summary for a selected period.

export type ReportSummary = {
  totalSales: number;

  totalCost: number;

  grossProfit: number;

  profitMargin: number;

  transactionCount: number;

  itemsSold: number;

  averageTransactionValue: number;
};

// Current inventory summary.

export type ReportInventorySummary = {
  totalProducts: number;

  totalStock: number;

  inStockCount: number;

  lowStockCount: number;

  outOfStockCount: number;

  inventoryCostValue: number;

  inventoryRetailValue: number;
};

// Individual sales chart data point.

export type ReportChartPoint = {
  id: string;

  label: string;

  fullLabel: string;

  startDate: Date;

  endDate: Date;

  totalSales: number;

  totalCost: number;

  grossProfit: number;

  transactionCount: number;

  itemsSold: number;
};

// Complete sales chart information.

export type ReportChartData = {
  period: ReportPeriod;

  interval: ReportInterval;

  points: ReportChartPoint[];

  maximumSales: number;

  totalSales: number;
};

// Product performance during a selected period.

export type ReportProductPerformance = {
  productId: string;

  productName: string;

  quantitySold: number;

  totalSales: number;

  totalCost: number;

  grossProfit: number;

  profitMargin: number;
};

// Category performance during a selected period.

export type ReportCategoryPerformance = {
  category: ProductCategory | "Uncategorized";

  quantitySold: number;

  totalSales: number;

  totalCost: number;

  grossProfit: number;

  profitMargin: number;
};

// Transactions grouped by date.

export type ReportTransactionGroup = {
  id: string;

  date: Date;

  label: string;

  transactions: Sale[];

  totalSales: number;

  grossProfit: number;

  transactionCount: number;
};

// Complete report information.

export type ReportData = {
  period: ReportPeriod;

  dateRange: ReportDateRange;

  summary: ReportSummary;

  inventory: ReportInventorySummary;

  chart: ReportChartData;

  transactions: Sale[];

  transactionGroups: ReportTransactionGroup[];

  productPerformance: ReportProductPerformance[];

  categoryPerformance: ReportCategoryPerformance[];
};
