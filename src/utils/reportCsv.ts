import type {
    ReportExportData,
    ReportExportOptions,
} from "@/types/reportExport";

import {
    createCsvRow,
    formatReportGeneratedAt,
    getReportPeriodLabel,
} from "@/utils/reportExportUtils";

import { getLocalDateKey } from "@/utils/reportDates";

import { formatTransactionDateTime } from "@/utils/transactionHistory";

type CsvValue = string | number | null | undefined;

type CsvRows = CsvValue[][];

// Keep financial values numeric in spreadsheets.

function numericValue(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Number(value.toFixed(2));
}

// Add a section heading.

function addSection(rows: CsvRows, title: string): void {
  rows.push([]);
  rows.push([title]);
}

// Report information.

function addReportInformation(rows: CsvRows, data: ReportExportData): void {
  rows.push(["SPROUT BUSINESS REPORT"]);

  rows.push(["Shop name", data.shopName]);

  rows.push(["Report period", getReportPeriodLabel(data.period)]);

  rows.push(["Period label", data.dateRange.label]);

  rows.push(["Start date", getLocalDateKey(data.dateRange.startDate)]);

  rows.push(["End date", getLocalDateKey(data.dateRange.endDate)]);

  rows.push(["Generated at", formatReportGeneratedAt(data.generatedAt)]);

  rows.push(["Currency", "PHP"]);
}

// Financial summary.

function addFinancialSummary(rows: CsvRows, data: ReportExportData): void {
  const { summary } = data;

  addSection(rows, "FINANCIAL SUMMARY");

  rows.push(["Metric", "Value"]);

  rows.push(["Total sales", numericValue(summary.totalSales)]);

  rows.push(["Product costs", numericValue(summary.totalCost)]);

  rows.push(["Gross profit", numericValue(summary.grossProfit)]);

  rows.push(["Profit margin (%)", numericValue(summary.profitMargin)]);

  rows.push(["Transactions", summary.transactionCount]);

  rows.push(["Items sold", summary.itemsSold]);

  rows.push([
    "Average transaction",
    numericValue(summary.averageTransactionValue),
  ]);

  rows.push(["Note", "Gross profit excludes other operating expenses."]);
}

// Transaction history.

function addTransactionHistory(rows: CsvRows, data: ReportExportData): void {
  addSection(rows, "TRANSACTION HISTORY");

  rows.push([
    "Transaction reference",
    "Date and time",
    "Total items",
    "Payment method",
    "Total amount (PHP)",
    "Cash received (PHP)",
    "Change (PHP)",
  ]);

  if (data.transactions.length === 0) {
    rows.push(["No completed transactions for this period."]);

    return;
  }

  data.transactions.forEach((sale) => {
    rows.push([
      sale.id,

      formatTransactionDateTime(sale.createdAt),

      sale.totalItems,

      sale.paymentMethod,

      numericValue(sale.totalAmount),

      numericValue(sale.cashReceived),

      numericValue(sale.change),
    ]);
  });

  rows.push([
    "TOTAL",
    "",
    data.summary.itemsSold,
    "",
    numericValue(data.summary.totalSales),
  ]);
}

// Individual transaction items.

function addTransactionItems(rows: CsvRows, data: ReportExportData): void {
  addSection(rows, "TRANSACTION ITEMS");

  rows.push([
    "Transaction reference",
    "Date and time",
    "Product ID",
    "Product name",
    "Category",
    "Quantity",
    "Selling price (PHP)",
    "Subtotal (PHP)",
  ]);

  if (data.transactions.length === 0) {
    rows.push(["No transaction items for this period."]);

    return;
  }

  data.transactions.forEach((sale) => {
    sale.items.forEach((item) => {
      rows.push([
        sale.id,

        formatTransactionDateTime(sale.createdAt),

        item.productId,

        item.productName,

        item.category ?? "Uncategorized",

        item.quantity,

        numericValue(item.sellingPrice),

        numericValue(item.subtotal),
      ]);
    });
  });
}

// Current inventory summary.

function addInventorySummary(rows: CsvRows, data: ReportExportData): void {
  const { inventory } = data;

  const potentialProfit =
    (Math.round(inventory.inventoryRetailValue * 100) -
      Math.round(inventory.inventoryCostValue * 100)) /
    100;

  addSection(rows, "INVENTORY SUMMARY");

  rows.push(["Metric", "Value"]);

  rows.push(["Total products", inventory.totalProducts]);

  rows.push(["Total stock units", inventory.totalStock]);

  rows.push(["Healthy stock products", inventory.inStockCount]);

  rows.push(["Low-stock products", inventory.lowStockCount]);

  rows.push(["Out-of-stock products", inventory.outOfStockCount]);

  rows.push([
    "Inventory cost value (PHP)",
    numericValue(inventory.inventoryCostValue),
  ]);

  rows.push([
    "Inventory retail value (PHP)",
    numericValue(inventory.inventoryRetailValue),
  ]);

  rows.push(["Potential gross profit (PHP)", numericValue(potentialProfit)]);

  rows.push([
    "Note",
    "Inventory reflects current stock at the time of export, not historical stock.",
  ]);

  rows.push([
    "Note",
    "Potential gross profit is an estimate, not earned profit.",
  ]);
}

// Product performance.

function addProductPerformance(rows: CsvRows, data: ReportExportData): void {
  addSection(rows, "PRODUCT PERFORMANCE");

  rows.push([
    "Product ID",
    "Product name",
    "Quantity sold",
    "Total sales (PHP)",
    "Total cost (PHP)",
    "Gross profit (PHP)",
    "Profit margin (%)",
  ]);

  if (data.productPerformance.length === 0) {
    rows.push(["No product sales for this period."]);

    return;
  }

  data.productPerformance.forEach((product) => {
    rows.push([
      product.productId,

      product.productName,

      product.quantitySold,

      numericValue(product.totalSales),

      numericValue(product.totalCost),

      numericValue(product.grossProfit),

      numericValue(product.profitMargin),
    ]);
  });
}

// Category performance.

function addCategoryPerformance(rows: CsvRows, data: ReportExportData): void {
  addSection(rows, "CATEGORY PERFORMANCE");

  rows.push([
    "Category",
    "Quantity sold",
    "Total sales (PHP)",
    "Total cost (PHP)",
    "Gross profit (PHP)",
    "Profit margin (%)",
  ]);

  if (data.categoryPerformance.length === 0) {
    rows.push(["No category sales for this period."]);

    return;
  }

  data.categoryPerformance.forEach((category) => {
    rows.push([
      category.category,

      category.quantitySold,

      numericValue(category.totalSales),

      numericValue(category.totalCost),

      numericValue(category.grossProfit),

      numericValue(category.profitMargin),
    ]);
  });
}

// Report footer.

function addReportFooter(rows: CsvRows): void {
  rows.push([]);

  rows.push(["CONFIDENTIAL BUSINESS REPORT"]);

  rows.push(["This report may contain private business information."]);

  rows.push(["Generated by Sprout"]);

  rows.push(["Grow your small business, one sale at a time."]);
}

// Generate the complete CSV report.

export function generateReportCsv(
  data: ReportExportData,
  options: ReportExportOptions,
): string {
  const rows: CsvRows = [];

  // Report information is always included.

  addReportInformation(rows, data);

  // Include only the selected sections.

  if (options.includeFinancialSummary) {
    addFinancialSummary(rows, data);
  }

  if (options.includeTransactions) {
    addTransactionHistory(rows, data);

    addTransactionItems(rows, data);
  }

  if (options.includeInventorySummary) {
    addInventorySummary(rows, data);
  }

  if (options.includeProductPerformance) {
    addProductPerformance(rows, data);
  }

  if (options.includeCategoryPerformance) {
    addCategoryPerformance(rows, data);
  }

  addReportFooter(rows);

  // Use a consistent number of columns.

  const columnCount = rows.reduce(
    (maximum, row) => Math.max(maximum, row.length),
    1,
  );

  const csv = rows
    .map((row) => {
      const paddedRow = [...row];

      while (paddedRow.length < columnCount) {
        paddedRow.push("");
      }

      return createCsvRow(paddedRow);
    })
    .join("\r\n");

  // UTF-8 BOM improves Excel compatibility.

  return "\uFEFF" + csv;
}
