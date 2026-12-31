import { useQuery } from "@tanstack/react-query";

import { getBusinessSnapshot } from "@/services/businessService";

export const businessKey = (userId: string) => ["business", userId] as const;

// The seller's products and sales as last loaded from the server.

export function useBusinessSnapshot(userId: string) {
  return useQuery({
    queryKey: businessKey(userId),
    queryFn: () => getBusinessSnapshot(userId),

    // Stock must be current, so an old copy is never reused.
    staleTime: 0,
    gcTime: 0,

    // Every reload counts as new, even when the data is identical.
    structuralSharing: false,

    // Reload only on request, never in the middle of a sale.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
