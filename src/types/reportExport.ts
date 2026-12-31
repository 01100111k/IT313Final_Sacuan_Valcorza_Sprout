import type {
    ReportCategoryPerformance,
    ReportDateRange,
    ReportInventorySummary,
    ReportPeriod,
    ReportProductPerformance,
    ReportSummary,
} from "@/types/report";

import type { Sale } from "@/types/sale";

export type ReportExportFormat = "pdf" | "csv";

export type ReportExportAction = "save" | "share";

export type ReportExportOptions = {
  format: ReportExportFormat;
  includeTransactions: boolean;
  includeFinancialSummary: boolean;
  includeInventorySummary: boolean;
  includeProductPerformance: boolean;
  includeCategoryPerformance: boolean;
};

export type ReportExportData = {
  shopName: string;
  generatedAt: Date;
  period: ReportPeriod;
  dateRange: ReportDateRange;
  summary: ReportSummary;
  inventory: ReportInventorySummary;
  transactions: Sale[];
  productPerformance: ReportProductPerformance[];
  categoryPerformance: ReportCategoryPerformance[];
};

export type ReportExportResult = {
  uri: string;
  fileName: string;
  format: ReportExportFormat;
  mimeType: string;
};

export const DEFAULT_REPORT_EXPORT_OPTIONS: ReportExportOptions = {
  format: "pdf",
  includeTransactions: true,
  includeFinancialSummary: true,
  includeInventorySummary: true,
  includeProductPerformance: true,
  includeCategoryPerformance: true,
};
