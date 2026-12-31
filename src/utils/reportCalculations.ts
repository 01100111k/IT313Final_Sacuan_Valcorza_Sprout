import type { Product } from "@/types/product";
import type { Sale } from "@/types/sale";

import type {
  ReportCategoryPerformance,
  ReportDateRange,
  ReportInventorySummary,
  ReportProductPerformance,
  ReportSummary,
  ReportTransactionGroup,
} from "@/types/report";

import {
  formatTransactionDate,
  getLocalDateKey,
  isDateWithinRange,
  startOfDay,
} from "@/utils/reportDates";

// Convert monetary values into cents.
// Helps prevent floating-point errors.

function toCents(amount: number): number {
  return Math.round(amount * 100);
}

// Convert cents back into pesos.

function fromCents(amount: number): number {
  return amount / 100;
}

// Round a monetary value to two decimals.

export function roundMoney(amount: number): number {
  return fromCents(toCents(amount));
}

// Calculate profit margin.

export function calculateProfitMargin(
  totalSales: number,
  grossProfit: number,
): number {
  if (totalSales <= 0) {
    return 0;
  }

  return Math.round((grossProfit / totalSales) * 10000) / 100;
}

// Filter sales within the selected date range.
// Sort transactions from newest to oldest.

export function filterSalesByDateRange(
  sales: Sale[],
  range: ReportDateRange,
): Sale[] {
  return sales
    .filter((sale) => isDateWithinRange(sale.createdAt, range))
    .sort(
      (first, second) =>
        new Date(second.createdAt).getTime() -
        new Date(first.createdAt).getTime(),
    );
}

// Calculate the financial report summary.

export function calculateReportSummary(sales: Sale[]): ReportSummary {
  let salesInCents = 0;
  let costInCents = 0;
  let itemsSold = 0;

  for (const sale of sales) {
    salesInCents += toCents(sale.totalAmount);

    costInCents += toCents(sale.totalCost);

    itemsSold += sale.totalItems;
  }

  const totalSales = fromCents(salesInCents);

  const totalCost = fromCents(costInCents);

  const grossProfit = fromCents(salesInCents - costInCents);

  const transactionCount = sales.length;

  const profitMargin = calculateProfitMargin(totalSales, grossProfit);

  const averageTransactionValue =
    transactionCount > 0 ? roundMoney(totalSales / transactionCount) : 0;

  return {
    totalSales,
    totalCost,
    grossProfit,
    profitMargin,
    transactionCount,
    itemsSold,
    averageTransactionValue,
  };
}

// Calculate current inventory statistics.

export function calculateInventorySummary(
  products: Product[],
): ReportInventorySummary {
  let totalStock = 0;

  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  let inventoryCostInCents = 0;
  let inventoryRetailInCents = 0;

  for (const product of products) {
    totalStock += product.stock;

    // Classify current stock status.

    if (product.stock <= 0) {
      outOfStockCount += 1;
    } else if (product.stock <= product.threshold) {
      lowStockCount += 1;
    } else {
      inStockCount += 1;
    }

    // Calculate current inventory value.

    inventoryCostInCents += toCents(product.unitCost) * product.stock;

    inventoryRetailInCents += toCents(product.sellingPrice) * product.stock;
  }

  return {
    totalProducts: products.length,

    totalStock,

    inStockCount,

    lowStockCount,

    outOfStockCount,

    inventoryCostValue: fromCents(inventoryCostInCents),

    inventoryRetailValue: fromCents(inventoryRetailInCents),
  };
}

// Calculate product performance using
// historical transaction information.

export function calculateProductPerformance(
  sales: Sale[],
): ReportProductPerformance[] {
  type ProductAccumulator = {
    productId: string;
    productName: string;
    quantitySold: number;
    salesInCents: number;
    costInCents: number;
  };

  const productMap = new Map<string, ProductAccumulator>();

  // Use the most recent recorded product name.

  const sortedSales = [...sales].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );

  for (const sale of sortedSales) {
    for (const item of sale.items) {
      const existing = productMap.get(item.productId);

      const itemSalesInCents = toCents(item.subtotal);

      const itemCostInCents = toCents(item.unitCost) * item.quantity;

      if (existing) {
        existing.quantitySold += item.quantity;

        existing.salesInCents += itemSalesInCents;

        existing.costInCents += itemCostInCents;
      } else {
        productMap.set(item.productId, {
          productId: item.productId,

          productName: item.productName,

          quantitySold: item.quantity,

          salesInCents: itemSalesInCents,

          costInCents: itemCostInCents,
        });
      }
    }
  }

  return Array.from(productMap.values())
    .map((product) => {
      const totalSales = fromCents(product.salesInCents);

      const totalCost = fromCents(product.costInCents);

      const grossProfit = fromCents(product.salesInCents - product.costInCents);

      return {
        productId: product.productId,

        productName: product.productName,

        quantitySold: product.quantitySold,

        totalSales,

        totalCost,

        grossProfit,

        profitMargin: calculateProfitMargin(totalSales, grossProfit),
      };
    })
    .sort(
      (first, second) =>
        second.quantitySold - first.quantitySold ||
        second.totalSales - first.totalSales ||
        first.productName.localeCompare(second.productName),
    );
}

// Calculate sales performance by category.

export function calculateCategoryPerformance(
  sales: Sale[],
): ReportCategoryPerformance[] {
  type Category = ReportCategoryPerformance["category"];

  type CategoryAccumulator = {
    category: Category;
    quantitySold: number;
    salesInCents: number;
    costInCents: number;
  };

  const categoryMap = new Map<Category, CategoryAccumulator>();

  for (const sale of sales) {
    for (const item of sale.items) {
      const category: Category =
        item.category === "Food" ||
        item.category === "Drinks" ||
        item.category === "Item"
          ? item.category
          : "Uncategorized";

      const itemSalesInCents = toCents(item.subtotal);

      const itemCostInCents = toCents(item.unitCost) * item.quantity;

      const existing = categoryMap.get(category);

      if (existing) {
        existing.quantitySold += item.quantity;

        existing.salesInCents += itemSalesInCents;

        existing.costInCents += itemCostInCents;
      } else {
        categoryMap.set(category, {
          category,

          quantitySold: item.quantity,

          salesInCents: itemSalesInCents,

          costInCents: itemCostInCents,
        });
      }
    }
  }

  return Array.from(categoryMap.values())
    .map((category) => {
      const totalSales = fromCents(category.salesInCents);

      const totalCost = fromCents(category.costInCents);

      const grossProfit = fromCents(
        category.salesInCents - category.costInCents,
      );

      return {
        category: category.category,

        quantitySold: category.quantitySold,

        totalSales,

        totalCost,

        grossProfit,

        profitMargin: calculateProfitMargin(totalSales, grossProfit),
      };
    })
    .sort((first, second) => second.totalSales - first.totalSales);
}

// Group transactions by local calendar date.

export function groupTransactionsByDate(
  sales: Sale[],
  referenceDate: Date = new Date(),
): ReportTransactionGroup[] {
  const groups = new Map<
    string,
    {
      date: Date;
      transactions: Sale[];
    }
  >();

  for (const sale of sales) {
    const saleDate = new Date(sale.createdAt);

    if (!Number.isFinite(saleDate.getTime())) {
      continue;
    }

    const dateKey = getLocalDateKey(saleDate);

    const existing = groups.get(dateKey);

    if (existing) {
      existing.transactions.push(sale);
    } else {
      groups.set(dateKey, {
        date: startOfDay(saleDate),
        transactions: [sale],
      });
    }
  }

  return Array.from(groups.entries())
    .map(([id, group]) => {
      const transactions = [...group.transactions].sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime(),
      );

      const summary = calculateReportSummary(transactions);

      return {
        id,

        date: group.date,

        label: formatTransactionDate(group.date, referenceDate),

        transactions,

        totalSales: summary.totalSales,

        grossProfit: summary.grossProfit,

        transactionCount: summary.transactionCount,
      };
    })
    .sort((first, second) => second.date.getTime() - first.date.getTime());
}

// Get the best-selling product
// based on quantity sold.

export function getBestSellingProduct(
  sales: Sale[],
): ReportProductPerformance | null {
  const performance = calculateProductPerformance(sales);

  return performance[0] ?? null;
}

// Get the product with the highest
// total gross profit.

export function getMostProfitableProduct(
  sales: Sale[],
): ReportProductPerformance | null {
  const performance = calculateProductPerformance(sales);

  const sorted = [...performance].sort(
    (first, second) => second.grossProfit - first.grossProfit,
  );

  return sorted[0] ?? null;
}
