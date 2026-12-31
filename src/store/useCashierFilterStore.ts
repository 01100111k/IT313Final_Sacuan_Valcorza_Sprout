import { create } from "zustand";

import type { CategoryFilter } from "@/utils/filterProducts";

type CashierFilterState = {
  search: string;
  category: CategoryFilter;
  setSearch: (search: string) => void;
  setCategory: (category: CategoryFilter) => void;
  clear: () => void;
};

// Search text and category of the Cashier screen.

export const useCashierFilterStore = create<CashierFilterState>()((set) => ({
  search: "",
  category: "All",
  setSearch: (search) => set({ search }),
  setCategory: (category) => set({ category }),
  clear: () => set({ search: "", category: "All" }),
}));
