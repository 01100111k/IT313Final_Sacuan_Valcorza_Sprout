import type { Product, ProductCategory } from "@/types/product";

export type CategoryFilter = "All" | ProductCategory;

export type StockFilter =
  | "All stock"
  | "In stock"
  | "Low stock"
  | "Out of stock";

export const CATEGORY_FILTERS: CategoryFilter[] = [
  "All",
  "Food",
  "Drinks",
  "Item",
];

export const STOCK_FILTERS: StockFilter[] = [
  "All stock",
  "In stock",
  "Low stock",
  "Out of stock",
];

function matchesStock(product: Product, stock: StockFilter): boolean {
  switch (stock) {
    case "In stock":
      return product.stock > product.threshold;

    case "Low stock":
      return product.stock > 0 && product.stock <= product.threshold;

    case "Out of stock":
      return product.stock <= 0;

    default:
      return true;
  }
}

// Keep the products that match the search text, category, and stock level.

export function filterProducts(
  products: Product[],
  search: string,
  category: CategoryFilter,
  stock: StockFilter = "All stock",
): Product[] {
  const query = search.trim().toLowerCase();

  return products.filter(
    (product) =>
      product.name.toLowerCase().includes(query) &&
      (category === "All" || product.category === category) &&
      matchesStock(product, stock),
  );
}
