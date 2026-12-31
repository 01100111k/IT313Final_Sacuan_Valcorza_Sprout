import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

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

// Search text, category, and stock level of the Products screen, kept after a restart.

export const useProductFilterStore = create<ProductFilterState>()(
  persist(
    (set) => ({
      search: "",
      category: "All",
      stock: "All stock",
      setSearch: (search) => set({ search }),
      setCategory: (category) => set({ category }),
      setStock: (stock) => set({ stock }),
      clear: () => set({ search: "", category: "All", stock: "All stock" }),
    }),
    {
      name: "sprout:product-filter:v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        search: state.search,
        category: state.category,
        stock: state.stock,
      }),
    },
  ),
);
