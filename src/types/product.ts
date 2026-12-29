export type ProductCategory = "Food" | "Drinks" | "Item";

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  sellingPrice: number;
  unitCost: number;
  stock: number;
  threshold: number;
  imageUri: string | null;
};
