import { Product } from "./product";

export type CartQuantities = Record<string, number>;

export type CartItem = {
  product: Product;
  quantity: number;
};
