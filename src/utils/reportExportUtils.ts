import type {
    ReportExportData,
    ReportExportFormat,
} from "@/types/reportExport";

import type { ReportData, ReportPeriod } from "@/types/report";

import { getLocalDateKey } from "@/utils/reportDates";

import { DEFAULT_SHOP_NAME } from "@/utils/receipt";

// Convert the report period into a readable label.

export function getReportPeriodLabel(period: ReportPeriod): string {
  const labels: Record<ReportPeriod, string> = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };

  return labels[period];
}

// Format the report generation date and time.

export function formatReportGeneratedAt(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

// Generate a safe and readable report filename.

export function getReportFileName(
  data: ReportExportData,
  format: ReportExportFormat,
): string {
  const period = getReportPeriodLabel(data.period);

  const startDate = getLocalDateKey(data.dateRange.startDate);

  const endDate = getLocalDateKey(data.dateRange.endDate);

  const datePart =
    startDate === endDate ? startDate : `${startDate}_to_${endDate}`;

  return `Sprout-${period}-Report-${datePart}.${format}`;
}

// Return the appropriate file MIME type.

export function getReportMimeType(format: ReportExportFormat): string {
  return format === "pdf" ? "application/pdf" : "text/csv";
}

// Escape special characters for safe HTML output.

export function escapeReportHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Escape CSV values and protect against
// spreadsheet formula injection.

export function escapeCsvValue(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let text = String(value);

  if (typeof value === "string" && /^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = "'" + text;
  }

  text = text.replace(/"/g, '""');

  return `"${text}"`;
}

// Convert an array of values into a CSV row.

export function createCsvRow(
  values: (string | number | null | undefined)[],
): string {
  return values.map(escapeCsvValue).join(",");
}

// Format financial values for CSV spreadsheets.

export function formatCsvMoney(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "0.00";
  }

  return amount.toFixed(2);
}

// Prepare the actual report data for exporting.

export function prepareReportExportData(
  report: ReportData,
  shopName: string = DEFAULT_SHOP_NAME,
): ReportExportData {
  return {
    shopName: shopName.trim() || DEFAULT_SHOP_NAME,

    generatedAt: new Date(),

    period: report.period,

    dateRange: {
      ...report.dateRange,
      startDate: new Date(report.dateRange.startDate.getTime()),
      endDate: new Date(report.dateRange.endDate.getTime()),
    },

    summary: {
      ...report.summary,
    },

    inventory: {
      ...report.inventory,
    },

    transactions: report.transactions.map((sale) => ({
      ...sale,
      items: sale.items.map((item) => ({
        ...item,
      })),
    })),

    productPerformance: report.productPerformance.map((product) => ({
      ...product,
    })),

    categoryPerformance: report.categoryPerformance.map((category) => ({
      ...category,
    })),
  };
}
