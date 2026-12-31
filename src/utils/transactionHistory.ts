import type { Sale } from "@/types/sale";

import { calculateProfitMargin, roundMoney } from "@/utils/reportCalculations";

import { formatCurrency } from "@/utils/formatCurrency";

// Format the transaction time.

export function formatTransactionTime(value: string | Date): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Unknown time";
  }

  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

// Format the complete transaction date.

export function formatTransactionDateTime(value: string | Date): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

// Format the transaction reference.

export function formatTransactionReference(saleId: string): string {
  return saleId.trim();
}

// Format the payment method.

export function formatPaymentMethod(method: string): string {
  const normalized = method.trim().toLowerCase();

  if (normalized === "cash") {
    return "Cash payment";
  }

  if (!normalized) {
    return "Unknown payment method";
  }

  return normalized.charAt(0).toUpperCase() + normalized.slice(1) + " payment";
}

// Format the total item quantity.

export function formatTransactionItemCount(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? "item" : "items"}`;
}

// Calculate historical transaction gross profit.

export function getTransactionGrossProfit(sale: Sale): number {
  return roundMoney(sale.totalAmount - sale.totalCost);
}

// Calculate historical transaction profit margin.

export function getTransactionProfitMargin(sale: Sale): number {
  return calculateProfitMargin(
    sale.totalAmount,
    getTransactionGrossProfit(sale),
  );
}

// Calculate gross profit for a purchased item.

export function getTransactionItemProfit(item: Sale["items"][number]): number {
  const revenueInCents = Math.round(item.subtotal * 100);

  const costInCents = Math.round(item.unitCost * 100) * item.quantity;

  return (revenueInCents - costInCents) / 100;
}

// Normalize text for transaction searching.

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

// Create searchable transaction information.

function getTransactionSearchText(sale: Sale): string {
  const itemText = sale.items
    .map((item) =>
      [item.productName, item.category ?? "", item.quantity.toString()].join(
        " ",
      ),
    )
    .join(" ");

  return normalizeSearchText(
    [
      sale.id,

      formatTransactionReference(sale.id),

      formatTransactionDateTime(sale.createdAt),

      formatTransactionTime(sale.createdAt),

      formatPaymentMethod(sale.paymentMethod),

      sale.totalAmount.toString(),

      sale.totalAmount.toFixed(2),

      formatCurrency(sale.totalAmount),

      formatTransactionItemCount(sale.totalItems),

      itemText,
    ].join(" "),
  );
}

// Search transactions using multiple keywords.

export function searchTransactions(sales: Sale[], query: string): Sale[] {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return [...sales];
  }

  const keywords = normalizedQuery.split(" ");

  return sales.filter((sale) => {
    const searchableText = getTransactionSearchText(sale);

    return keywords.every((keyword) => searchableText.includes(keyword));
  });
}

// Sort transactions from newest to oldest.

export function sortTransactionsNewestFirst(sales: Sale[]): Sale[] {
  return [...sales].sort((first, second) => {
    const firstTime = new Date(first.createdAt).getTime();

    const secondTime = new Date(second.createdAt).getTime();

    const safeFirstTime = Number.isFinite(firstTime) ? firstTime : -Infinity;

    const safeSecondTime = Number.isFinite(secondTime) ? secondTime : -Infinity;

    if (safeFirstTime === safeSecondTime) {
      return 0;
    }

    return safeSecondTime - safeFirstTime;
  });
}

// Find a specific transaction by its ID.

export function findTransactionById(
  sales: Sale[],
  saleId: string,
): Sale | undefined {
  return sales.find((sale) => sale.id === saleId);
}
