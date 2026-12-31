import { supabase } from "../lib/supabase";
import type { Database } from "../types/database.types";
import type { Product, ProductCategory } from "../types/product";

export type CloudProduct = Database["public"]["Tables"]["products"]["Row"];

export interface CloudProductInput {
  name: string;
  category: ProductCategory;
  sellingPrice: number;
  unitCost: number;
  threshold: number;
}

export interface CreateCloudProductInput extends CloudProductInput {
  stock: number;
}

export interface StockAdjustment {
  expectedStock: number;
  newStock: number;
}

export async function getSellerShopId(expectedUserId: string): Promise<string> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || user.id !== expectedUserId) {
    throw new Error("Seller session unavailable.");
  }

  const { data, error } = await supabase.from("shops").select("id")
    .eq("owner_id", expectedUserId).single();

  if (error || !data) throw new Error("Unable to retrieve your shop.");
  return data.id;
}

export function mapCloudProduct(
  row: CloudProduct,
  imageUri: string | null = null,
): Product {
  if (row.category !== "Food" && row.category !== "Drinks" && row.category !== "Item") {
    throw new Error("Invalid product category.");
  }

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    sellingPrice: row.selling_price,
    unitCost: row.unit_cost,
    stock: row.stock,
    threshold: row.threshold,
    imageUri,
  };
}

function requireProduct(
  data: CloudProduct | CloudProduct[] | null,
  shopId: string,
  productId: string,
): CloudProduct {
  const product = Array.isArray(data) ? data[0] : data;

  if (!product || product.shop_id !== shopId || product.id !== productId) {
    throw new Error("Unable to verify the saved product.");
  }
  return product;
}

export async function getCloudProducts(shopId: string): Promise<CloudProduct[]> {
  const { data: shop, error: shopError } = await supabase.from("shops")
    .select("id").eq("id", shopId).maybeSingle();
  if (shopError || !shop) throw new Error("Unable to access your shop.");

  const products: CloudProduct[] = [];
  let lastId: string | undefined;
  while (true) {
    let query = supabase.from("products").select("*")
      .eq("shop_id", shopId).eq("is_archived", false)
      .order("id", { ascending: true }).limit(500);
    if (lastId) query = query.gt("id", lastId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data?.length) break;
    products.push(...data);
    if (data.length < 500) break;
    lastId = data[data.length - 1].id;
  }

  return products.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createCloudProduct(
  shopId: string,
  productId: string,
  input: CreateCloudProductInput,
): Promise<CloudProduct> {
  const { data, error } = await supabase.rpc("sprout_create_product", {
    p_shop_id: shopId,
    p_product_id: productId,
    p_name: input.name.trim(),
    p_category: input.category,
    p_selling_price: input.sellingPrice,
    p_unit_cost: input.unitCost,
    p_stock: input.stock,
    p_threshold: input.threshold,
  });
  if (error) throw new Error(error.message);
  return requireProduct(data, shopId, productId);
}

export async function updateCloudProduct(
  shopId: string,
  productId: string,
  input: CloudProductInput,
  adjustment?: StockAdjustment,
): Promise<CloudProduct> {
  const { data, error } = await supabase.rpc("sprout_update_product", {
    p_shop_id: shopId,
    p_product_id: productId,
    p_name: input.name.trim(),
    p_category: input.category,
    p_selling_price: input.sellingPrice,
    p_unit_cost: input.unitCost,
    p_threshold: input.threshold,
    ...(adjustment
      ? { p_expected_stock: adjustment.expectedStock, p_new_stock: adjustment.newStock }
      : {}),
  });
  if (error) throw new Error(error.message);
  return requireProduct(data, shopId, productId);
}

export async function restockCloudProduct(
  shopId: string,
  productId: string,
  movementId: string,
  quantity: number,
  notes?: string,
): Promise<CloudProduct> {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error("Restock quantity must be a positive whole number.");
  }

  const { data, error } = await supabase.rpc("sprout_restock_product", {
    p_shop_id: shopId,
    p_product_id: productId,
    p_movement_id: movementId,
    p_quantity: quantity,
    ...(notes ? { p_notes: notes.trim() } : {}),
  });
  if (error) throw new Error(error.message);
  return requireProduct(data, shopId, productId);
}

export async function archiveCloudProduct(
  shopId: string,
  productId: string,
): Promise<CloudProduct> {
  const { data, error } = await supabase.rpc("sprout_archive_product", {
    p_shop_id: shopId,
    p_product_id: productId,
  });
  if (error) throw new Error(error.message);
  return requireProduct(data, shopId, productId);
}
