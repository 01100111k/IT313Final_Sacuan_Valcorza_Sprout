import {
  getCloudProducts,
  getSellerShopId,
  type CloudProduct,
} from "@/services/productService";
import { getCloudSales } from "@/services/saleService";

import type { Sale } from "@/types/sale";

export type BusinessSnapshot = {
  shopId: string;
  products: CloudProduct[];
  sales: Sale[];
};

// Load the seller's shop with its products and sales. Throws on any error.

export async function getBusinessSnapshot(
  userId: string,
): Promise<BusinessSnapshot> {
  const shopId = await getSellerShopId(userId);

  const [products, sales] = await Promise.all([
    getCloudProducts(shopId),
    getCloudSales(shopId),
  ]);

  return { shopId, products, sales };
}
