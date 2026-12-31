import { useEffect } from "react";

import { useAuthContext } from "@/context/AuthContext";
import { useCashierFilterStore } from "@/store/useCashierFilterStore";
import { useProductFilterStore } from "@/store/useProductFilterStore";

const clearFilters = () => {
  useCashierFilterStore.getState().clear();
  useProductFilterStore.getState().clear();
};

// The next seller on this device must not see the previous seller's filters.

export function useClearFiltersOnSignOut() {
  const { status } = useAuthContext();

  useEffect(() => {
    if (status !== "signed-out") return;

    clearFilters();

    // Saved filters may still be loading, so clear again once they arrive.

    const stopCashier =
      useCashierFilterStore.persist.onFinishHydration(clearFilters);
    const stopProduct =
      useProductFilterStore.persist.onFinishHydration(clearFilters);

    return () => {
      stopCashier();
      stopProduct();
    };
  }, [status]);
}
