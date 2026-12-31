import { CartItem } from "@/types/cart";
import { Sale } from "@/types/sale";
import { fromCentavos, toCentavos } from "@/utils/payment";

export function createSale(
  items: CartItem[],
  cashReceived: number,
  id: string,
): Sale {
  if (items.length === 0) {
    throw new Error("The cart is empty.");
  }

  const saleItems = items.map(({ product, quantity }) => {
    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > product.stock
    ) {
      throw new Error(`Invalid quantity for ${product.name}.`);
    }

    return {
      productId: product.id,
      productName: product.name,
      category: product.category,
      quantity,
      sellingPrice: product.sellingPrice,
      unitCost: product.unitCost,
      subtotal: fromCentavos(toCentavos(product.sellingPrice) * quantity),
    };
  });

  const totalItems = saleItems.reduce((sum, item) => sum + item.quantity, 0);

  const totalCentavos = saleItems.reduce(
    (sum, item) => sum + toCentavos(item.subtotal),
    0,
  );

  const costCentavos = saleItems.reduce(
    (sum, item) => sum + toCentavos(item.unitCost) * item.quantity,
    0,
  );

  const cashCentavos = toCentavos(cashReceived);

  if (!Number.isSafeInteger(cashCentavos) || cashCentavos < totalCentavos) {
    throw new Error("Insufficient or invalid payment.");
  }

  return {
    id,
    createdAt: new Date().toISOString(),
    items: saleItems,
    totalItems,
    totalAmount: fromCentavos(totalCentavos),
    totalCost: fromCentavos(costCentavos),
    grossProfit: fromCentavos(totalCentavos - costCentavos),
    cashReceived: fromCentavos(cashCentavos),
    change: fromCentavos(cashCentavos - totalCentavos),
    paymentMethod: "Cash",
  };
}
