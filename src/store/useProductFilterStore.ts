import { create } from "zustand";

import type { CategoryFilter, StockFilter } from "@/utils/filterProducts";

type ProductFilterState = {
  search: string;
  category: CategoryFilter;
  stock: StockFilter;
  setSearch: (search: string) => void;
  setCategory: (category: CategoryFilter) => void;
  setStock: (stock: StockFilter) => void;
  clear: () => void;
};

// Search text, category, and stock level of the Products screen.

export const useProductFilterStore = create<ProductFilterState>()((set) => ({
  search: "",
  category: "All",
  stock: "All stock",
  setSearch: (search) => set({ search }),
  setCategory: (category) => set({ category }),
  setStock: (stock) => set({ stock }),
  clear: () => set({ search: "", category: "All", stock: "All stock" }),
}));
