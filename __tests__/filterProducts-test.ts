import type { Product } from "@/types/product";
import { filterProducts } from "@/utils/filterProducts";

const product = (
  name: string,
  category: Product["category"],
  stock: number,
): Product => ({
  id: name,
  name,
  category,
  stock,
  threshold: 5,
  sellingPrice: 10,
  unitCost: 5,
  imageUri: null,
});

const products = [
  product("Iced Coffee", "Drinks", 20),
  product("Milk Tea", "Drinks", 5),
  product("Coffee Bun", "Food", 0),
  product("Notebook", "Item", 6),
];

const names = (...args: Parameters<typeof filterProducts>) =>
  filterProducts(...args).map((item) => item.name);

describe("filterProducts", () => {
  it("ignores letter case and extra spaces in the search", () => {
    expect(names(products, "  COFFEE ", "All")).toEqual([
      "Iced Coffee",
      "Coffee Bun",
    ]);
  });

  it("combines the search with the category", () => {
    expect(names(products, "coffee", "Drinks")).toEqual(["Iced Coffee"]);
  });

  it("treats stock equal to the threshold as low", () => {
    expect(names(products, "", "All", "Low stock")).toEqual(["Milk Tea"]);
    expect(names(products, "", "All", "In stock")).toEqual([
      "Iced Coffee",
      "Notebook",
    ]);
  });

  it("does not count sold-out products as low stock", () => {
    expect(names(products, "", "All", "Out of stock")).toEqual(["Coffee Bun"]);
  });
});
