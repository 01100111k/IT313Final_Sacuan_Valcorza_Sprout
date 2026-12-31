import { ProductCategory } from "@/types/product";

export type PaymentMethod = "Cash";

export type SaleItem = {
  productId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  sellingPrice: number;
  unitCost: number;
  subtotal: number;
};

export type Sale = {
  id: string;
  createdAt: string;
  items: SaleItem[];
  totalItems: number;
  totalAmount: number;
  totalCost: number;
  grossProfit: number;
  cashReceived: number;
  change: number;
  paymentMethod: PaymentMethod;
};
