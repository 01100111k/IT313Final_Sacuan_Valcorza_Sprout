import type {
    ReportExportData,
    ReportExportOptions,
} from "@/types/reportExport";

import { formatCurrency } from "@/utils/formatCurrency";

import {
    escapeReportHtml,
    formatReportGeneratedAt,
    getReportPeriodLabel,
} from "@/utils/reportExportUtils";

import { formatTransactionDateTime } from "@/utils/transactionHistory";

const escape = escapeReportHtml;

// Format currency for HTML output.

function money(amount: number): string {
  return escape(formatCurrency(amount));
}

// Format percentages.

function percent(value: number): string {
  return `${value.toFixed(2)}%`;
}

// Generate a reusable section heading.

function sectionTitle(title: string): string {
  return `
    <h2 class="section-title">
      ${escape(title)}
    </h2>
  `;
}

// Generate a reusable metric card.

function metric(
  label: string,
  value: string | number,
  negative = false,
): string {
  return `
    <div class="metric">
      <div class="metric-label">
        ${escape(label)}
      </div>

      <div class="metric-value ${negative ? "negative" : ""}">
        ${escape(value)}
      </div>
    </div>
  `;
}

// Generate an empty section message.

function emptyMessage(message: string): string {
  return `
    <div class="empty-message">
      ${escape(message)}
    </div>
  `;
}

// Financial summary.

function financialSection(data: ReportExportData): string {
  const { summary } = data;

  return `
    <section>
      ${sectionTitle("Financial summary")}

      <div class="metrics">

        ${metric("Total sales", formatCurrency(summary.totalSales))}

        ${metric(
          "Gross profit",
          formatCurrency(summary.grossProfit),
          summary.grossProfit < 0,
        )}

        ${metric("Product costs", formatCurrency(summary.totalCost))}

        ${metric(
          "Profit margin",
          percent(summary.profitMargin),
          summary.profitMargin < 0,
        )}

        ${metric("Transactions", summary.transactionCount.toLocaleString())}

        ${metric("Items sold", summary.itemsSold.toLocaleString())}

        ${metric(
          "Average transaction",
          formatCurrency(summary.averageTransactionValue),
        )}

      </div>

      <p class="note">
        Gross profit is calculated by subtracting
        product costs from sales revenue.
        It does not include other operating expenses.
      </p>
    </section>
  `;
}

// Transaction history.

function transactionsSection(data: ReportExportData): string {
  const { transactions } = data;

  if (transactions.length === 0) {
    return `
      <section>
        ${sectionTitle("Transaction history")}

        ${emptyMessage("No completed transactions for this period.")}
      </section>
    `;
  }

  const rows = transactions
    .map(
      (sale) => `
    <tr>
      <td class="reference">
        ${escape(sale.id)}
      </td>

      <td>
        ${escape(formatTransactionDateTime(sale.createdAt))}
      </td>

      <td class="number">
        ${sale.totalItems}
      </td>

      <td>
        ${escape(sale.paymentMethod)}
      </td>

      <td class="number">
        ${money(sale.totalAmount)}
      </td>
    </tr>
  `,
    )
    .join("");

  return `
    <section>
      ${sectionTitle("Transaction history")}

      <table>
        <thead>
          <tr>
            <th>Reference</th>
            <th>Date and time</th>
            <th class="number">Items</th>
            <th>Payment</th>
            <th class="number">Amount</th>
          </tr>
        </thead>

        <tbody>
          ${rows}
        </tbody>

        <tfoot>
          <tr>
            <td colspan="2">
              Total
            </td>

            <td class="number">
              ${data.summary.itemsSold}
            </td>

            <td></td>

            <td class="number">
              ${money(data.summary.totalSales)}
            </td>
          </tr>
        </tfoot>
      </table>

      <p class="note">
        ${transactions.length.toLocaleString()}
        completed transactions within the
        selected reporting period.
      </p>
    </section>
  `;
}

// Current inventory summary.

function inventorySection(data: ReportExportData): string {
  const { inventory } = data;

  const potentialProfit =
    (Math.round(inventory.inventoryRetailValue * 100) -
      Math.round(inventory.inventoryCostValue * 100)) /
    100;

  return `
    <section>
      ${sectionTitle("Inventory summary")}

      <div class="metrics">

        ${metric("Total products", inventory.totalProducts.toLocaleString())}

        ${metric("Total stock units", inventory.totalStock.toLocaleString())}

        ${metric("Healthy stock", inventory.inStockCount.toLocaleString())}

        ${metric(
          "Low-stock products",
          inventory.lowStockCount.toLocaleString(),
        )}

        ${metric(
          "Out-of-stock products",
          inventory.outOfStockCount.toLocaleString(),
        )}

        ${metric(
          "Inventory cost value",
          formatCurrency(inventory.inventoryCostValue),
        )}

        ${metric(
          "Inventory retail value",
          formatCurrency(inventory.inventoryRetailValue),
        )}

        ${metric(
          "Potential gross profit",
          formatCurrency(potentialProfit),
          potentialProfit < 0,
        )}

      </div>

      <p class="note">
        Inventory information reflects current stock
        at the time this report was generated,
        regardless of the selected sales period.
        Potential gross profit is an estimate,
        not earned profit.
      </p>
    </section>
  `;
}

// Product performance.

function productPerformanceSection(data: ReportExportData): string {
  const { productPerformance } = data;

  if (productPerformance.length === 0) {
    return `
      <section>
        ${sectionTitle("Product performance")}

        ${emptyMessage("No product sales for this period.")}
      </section>
    `;
  }

  const rows = productPerformance
    .map(
      (product) => `
      <tr>
        <td>
          ${escape(product.productName)}
        </td>

        <td class="number">
          ${product.quantitySold}
        </td>

        <td class="number">
          ${money(product.totalSales)}
        </td>

        <td class="number">
          ${money(product.totalCost)}
        </td>

        <td class="number ${product.grossProfit < 0 ? "negative" : ""}">
          ${money(product.grossProfit)}
        </td>

        <td class="number">
          ${percent(product.profitMargin)}
        </td>
      </tr>
    `,
    )
    .join("");

  return `
    <section>
      ${sectionTitle("Product performance")}

      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th class="number">Qty</th>
            <th class="number">Sales</th>
            <th class="number">Cost</th>
            <th class="number">Profit</th>
            <th class="number">Margin</th>
          </tr>
        </thead>

        <tbody>
          ${rows}
        </tbody>
      </table>

      <p class="note">
        Product performance uses recorded sale
        information, including original prices
        and costs.
      </p>
    </section>
  `;
}

// Category performance.

function categoryPerformanceSection(data: ReportExportData): string {
  const { categoryPerformance } = data;

  if (categoryPerformance.length === 0) {
    return `
      <section>
        ${sectionTitle("Category performance")}

        ${emptyMessage("No category sales for this period.")}
      </section>
    `;
  }

  const rows = categoryPerformance
    .map(
      (category) => `
      <tr>
        <td>
          ${escape(category.category)}
        </td>

        <td class="number">
          ${category.quantitySold}
        </td>

        <td class="number">
          ${money(category.totalSales)}
        </td>

        <td class="number">
          ${money(category.totalCost)}
        </td>

        <td class="number ${category.grossProfit < 0 ? "negative" : ""}">
          ${money(category.grossProfit)}
        </td>

        <td class="number">
          ${percent(category.profitMargin)}
        </td>
      </tr>
    `,
    )
    .join("");

  return `
    <section>
      ${sectionTitle("Category performance")}

      <table>
        <thead>
          <tr>
            <th>Category</th>
            <th class="number">Qty</th>
            <th class="number">Sales</th>
            <th class="number">Cost</th>
            <th class="number">Profit</th>
            <th class="number">Margin</th>
          </tr>
        </thead>

        <tbody>
          ${rows}
        </tbody>
      </table>
    </section>
  `;
}

// Generate the complete PDF HTML template.

export function generateReportHtml(
  data: ReportExportData,
  options: ReportExportOptions,
): string {
  const periodLabel = getReportPeriodLabel(data.period);

  const sections = [
    options.includeFinancialSummary ? financialSection(data) : "",

    options.includeTransactions ? transactionsSection(data) : "",

    options.includeInventorySummary ? inventorySection(data) : "",

    options.includeProductPerformance ? productPerformanceSection(data) : "",

    options.includeCategoryPerformance ? categoryPerformanceSection(data) : "",
  ]
    .filter(Boolean)
    .join("");

  return `
    <!DOCTYPE html>

    <html lang="en">

    <head>
      <meta charset="UTF-8" />

      <meta
        name="viewport"
        content="width=device-width, initial-scale=1"
      />

      <title>
        Sprout ${escape(periodLabel)} Report
      </title>

      <style>

        @page {
          size: A4;
          margin: 16mm 14mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 11px;
          line-height: 1.5;
          color: #183E2E;
          background: #FFFFFF;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          padding-bottom: 16px;
          border-bottom: 3px solid #237653;
          margin-bottom: 22px;
        }

        .brand {
          color: #237653;
          font-size: 32px;
          font-weight: 700;
          letter-spacing: -1.5px;
          line-height: 1.1;
        }

        .shop-name {
          color: #6B756E;
          font-size: 12px;
          margin-top: 5px;
          overflow-wrap: anywhere;
        }

        .report-label {
          text-align: right;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .generated-date {
          font-size: 10px;
          color: #6B756E;
          font-weight: normal;
          text-transform: none;
          margin-top: 4px;
        }

        h1 {
          font-size: 23px;
          margin: 0 0 5px;
          color: #183E2E;
        }

        .report-period {
          color: #6B756E;
          margin-bottom: 18px;
        }

        .hero {
          background: #183E2E;
          color: #FFFFFF;
          padding: 20px;
          border-radius: 12px;
          margin-bottom: 22px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .hero-label {
          font-size: 12px;
          color: #E8F1E9;
        }

        .hero-value {
          font-size: 30px;
          font-weight: 700;
          margin: 5px 0;
        }

        .hero-note {
          color: #E8F1E9;
          font-size: 11px;
        }

        section {
          margin-bottom: 24px;
        }

        .section-title {
          font-size: 16px;
          font-weight: 700;
          color: #183E2E;
          border-bottom: 1px solid #E1E6E0;
          padding-bottom: 7px;
          margin: 0 0 12px;
          break-after: avoid;
          page-break-after: avoid;
        }

        .metrics {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .metric {
          flex: 0 0 calc(50% - 5px);
          min-width: 0;
          padding: 12px;
          background: #F8F9F6;
          border: 1px solid #E1E6E0;
          border-radius: 8px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .metric-label {
          color: #6B756E;
          font-size: 10px;
          margin-bottom: 5px;
        }

        .metric-value {
          font-size: 18px;
          font-weight: 700;
          color: #237653;
          overflow-wrap: anywhere;
        }

        .negative {
          color: #B42318;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10px;
          table-layout: auto;
        }

        thead {
          display: table-header-group;
        }

        tfoot {
          display: table-row-group;
        }

        th {
          background: #E8F1E9;
          color: #183E2E;
          text-align: left;
          font-weight: 700;
          padding: 9px 7px;
        }

        td {
          padding: 9px 7px;
          border-bottom: 1px solid #E1E6E0;
          vertical-align: top;
          overflow-wrap: anywhere;
        }

        tr {
          break-inside: avoid;
          page-break-inside: avoid;
        }

        tbody tr:nth-child(even) {
          background: #F8F9F6;
        }

        tfoot td {
          font-weight: 700;
          background: #E8F1E9;
        }

        .number {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        .reference {
          font-size: 9px;
          word-break: break-all;
        }

        .note {
          color: #6B756E;
          font-size: 10px;
          line-height: 1.5;
          margin-top: 10px;
        }

        .empty-message {
          background: #F8F9F6;
          border: 1px solid #E1E6E0;
          border-radius: 8px;
          color: #6B756E;
          padding: 16px;
          text-align: center;
        }

        .footer {
          border-top: 2px solid #237653;
          padding-top: 14px;
          margin-top: 24px;
          text-align: center;
          color: #6B756E;
          font-size: 10px;
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .footer-brand {
          font-size: 12px;
          color: #237653;
          font-weight: 700;
          margin-bottom: 5px;
        }

        .confidential {
          color: #986533;
          font-weight: 700;
          margin-bottom: 5px;
        }

      </style>
    </head>

    <body>

      <header class="header">

        <div>
          <div class="brand">sprout</div>

          <div class="shop-name">
            ${escape(data.shopName)}
          </div>
        </div>

        <div class="report-label">
          ${escape(periodLabel)} Sales Report

          <div class="generated-date">
            Generated:
            ${escape(formatReportGeneratedAt(data.generatedAt))}
          </div>
        </div>

      </header>

      <h1>Business performance report</h1>

      <div class="report-period">
        Reporting period:
        ${escape(data.dateRange.label)}
      </div>

      ${
        options.includeFinancialSummary
          ? `
            <div class="hero">

              <div class="hero-label">
                Total sales
              </div>

              <div class="hero-value">
                ${money(data.summary.totalSales)}
              </div>

              <div class="hero-note">
                ${data.summary.transactionCount}
                completed transactions
              </div>

            </div>
          `
          : ""
      }

      ${sections || emptyMessage("No report sections were selected.")}

      <footer class="footer">

        <div class="footer-brand">
          Powered by Sprout
        </div>

        <div class="confidential">
          Confidential business report
        </div>

        <div>
          This report may contain private
          business information.
        </div>

        <div>
          Grow your small business,
          one sale at a time.
        </div>

      </footer>

    </body>

    </html>
  `;
}
