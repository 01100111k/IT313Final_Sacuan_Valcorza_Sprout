import { supabase } from "../lib/supabase";
import type { Database } from "../types/database.types";
import type { Sale, SaleItem } from "../types/sale";

type SaleRow = Database["public"]["Tables"]["sales"]["Row"];
type SaleItemRow = Database["public"]["Tables"]["sale_items"]["Row"];

export type CheckoutItem = {
  product_id: string;
  quantity: number;
  expected_selling_price: number;
};

export type CloudCheckoutRequest = {
  shopId: string;
  saleId: string;
  items: CheckoutItem[];
  cashReceived: number;
};

export class CheckoutRequestError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "CheckoutRequestError";
    this.code = code;
  }
}

// Only explicit database rejections establish that the RPC was rolled back.
// An unknown transport or response failure must retain the same request ID.
export function isDefinitiveCheckoutFailure(error: unknown): boolean {
  return (
    error instanceof CheckoutRequestError &&
    (error.code === "P0001" ||
      error.code === "42501" ||
      error.code.startsWith("22") ||
      error.code.startsWith("23") ||
      error.code === "40001" ||
      error.code === "40P01")
  );
}

const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

function mapSaleItem(row: SaleItemRow): SaleItem {
  if (row.category !== "Food" && row.category !== "Drinks" && row.category !== "Item") {
    throw new Error("Invalid sale item category.");
  }

  return {
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    quantity: row.quantity,
    sellingPrice: row.selling_price,
    unitCost: row.unit_cost,
    subtotal: row.subtotal ?? roundMoney(row.selling_price * row.quantity),
  };
}

function mapSale(row: SaleRow, rows: SaleItemRow[]): Sale {
  const items = rows.map(mapSaleItem);

  if (
    items.length === 0 ||
    items.reduce((sum, item) => sum + item.quantity, 0) !== row.total_items ||
    row.payment_method !== "cash"
  ) {
    throw new Error("Unable to verify the saved transaction.");
  }

  return {
    id: row.id,
    createdAt: row.created_at,
    items,
    totalItems: row.total_items,
    totalAmount: row.total_amount,
    totalCost: row.total_cost,
    grossProfit: row.gross_profit ?? roundMoney(row.total_amount - row.total_cost),
    cashReceived: row.cash_received,
    change: row.change_amount ?? roundMoney(row.cash_received - row.total_amount),
    paymentMethod: "Cash",
  };
}

async function getSaleItems(shopId: string, saleId: string): Promise<SaleItemRow[]> {
  const { data, error } = await supabase
    .from("sale_items")
    .select("*")
    .eq("shop_id", shopId)
    .eq("sale_id", saleId)
    .order("id");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getCloudSaleById(
  shopId: string,
  saleId: string,
): Promise<Sale | null> {
  const { data, error } = await supabase
    .from("sales")
    .select("*")
    .eq("shop_id", shopId)
    .eq("id", saleId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return mapSale(data, await getSaleItems(shopId, saleId));
}

// Fetch seller-owned transactions and their historical line items.
export async function getCloudSales(shopId: string): Promise<Sale[]> {
  const sales: SaleRow[] = [];
  const items: SaleItemRow[] = [];

  let lastSaleId: string | undefined;
  let lastItemId: string | undefined;

  while (true) {
    let query = supabase.from("sales").select("*")
      .eq("shop_id", shopId).order("id").limit(500);
    if (lastSaleId) query = query.gt("id", lastSaleId);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data?.length) break;

    sales.push(...data);
    if (data.length < 500) break;
    lastSaleId = data[data.length - 1].id;
  }

  if (sales.length === 0) return [];

  while (true) {
    let query = supabase.from("sale_items").select("*")
      .eq("shop_id", shopId).order("id").limit(500);
    if (lastItemId) query = query.gt("id", lastItemId);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    if (!data?.length) break;

    items.push(...data);
    if (data.length < 500) break;
    lastItemId = data[data.length - 1].id;
  }

  const bySale = new Map<string, SaleItemRow[]>();

  for (const item of items) {
    const group = bySale.get(item.sale_id) ?? [];
    group.push(item);
    bySale.set(item.sale_id, group);
  }

  return sales
    .map((row) => mapSale(row, bySale.get(row.id) ?? []))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function completeCloudSale(
  request: CloudCheckoutRequest,
): Promise<Sale> {
  const { data, error } = await supabase.rpc("sprout_complete_sale", {
    p_shop_id: request.shopId,
    p_sale_id: request.saleId,
    p_items: request.items.map((item) => ({
      product_id: item.product_id,
      quantity: item.quantity,
      expected_selling_price: item.expected_selling_price,
    })),
    p_cash_received: request.cashReceived,
  });

  if (error) {
    throw new CheckoutRequestError(error.message, error.code ?? "");
  }

  // Supabase may represent a composite return as an object or one-row array.
  const row = Array.isArray(data) ? data[0] : data;

  if (!row || row.id !== request.saleId || row.shop_id !== request.shopId) {
    throw new Error("Unable to confirm the checkout response.");
  }

  return mapSale(row, await getSaleItems(request.shopId, request.saleId));
}
