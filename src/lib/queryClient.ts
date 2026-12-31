import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Try once more, then show the error view with its Try again button.
      retry: 1,

      // Report a failed request while offline instead of waiting silently.
      networkMode: "always",
    },
  },
});
