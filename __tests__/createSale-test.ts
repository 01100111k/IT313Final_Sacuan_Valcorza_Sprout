import type { Product } from "@/types/product";
import { createSale } from "@/utils/saleCalculations";

const pen: Product = {
  id: "pen",
  name: "Pen",
  category: "Item",
  sellingPrice: 10.1,
  unitCost: 7.05,
  stock: 3,
  threshold: 1,
  imageUri: null,
};

describe("createSale", () => {
  it("computes the total, profit, and change without rounding errors", () => {
    const sale = createSale([{ product: pen, quantity: 3 }], 50, "sale-1");

    expect(sale).toMatchObject({
      totalItems: 3,
      totalAmount: 30.3,
      totalCost: 21.15,
      grossProfit: 9.15,
      change: 19.7,
    });
  });

  it("accepts the exact amount", () => {
    expect(
      createSale([{ product: pen, quantity: 1 }], 10.1, "sale-1").change,
    ).toBe(0);
  });

  it("refuses a payment that is too small", () => {
    expect(() =>
      createSale([{ product: pen, quantity: 1 }], 10, "sale-1"),
    ).toThrow("Insufficient or invalid payment.");
  });

  it("refuses to sell more than the stock", () => {
    expect(() =>
      createSale([{ product: pen, quantity: 4 }], 100, "sale-1"),
    ).toThrow("Invalid quantity for Pen.");
  });

  it("refuses an empty cart", () => {
    expect(() => createSale([], 100, "sale-1")).toThrow("The cart is empty.");
  });
});
