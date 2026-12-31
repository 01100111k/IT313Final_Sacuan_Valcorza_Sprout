import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { CategoryFilter } from "@/utils/filterProducts";

type CashierFilterState = {
  search: string;
  category: CategoryFilter;
  setSearch: (search: string) => void;
  setCategory: (category: CategoryFilter) => void;
  clear: () => void;
};

// Search text and category of the Cashier screen, kept after a restart.

export const useCashierFilterStore = create<CashierFilterState>()(
  persist(
    (set) => ({
      search: "",
      category: "All",
      setSearch: (search) => set({ search }),
      setCategory: (category) => set({ category }),
      clear: () => set({ search: "", category: "All" }),
    }),
    {
      name: "sprout:cashier-filter:v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        search: state.search,
        category: state.category,
      }),
    },
  ),
);
