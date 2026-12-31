import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import CashierScreen from "@/app/(business)/(tabs)/cashier";
import { BusinessProvider } from "@/context/BusinessContext";
import { queryClient } from "@/lib/queryClient";
import { getBusinessSnapshot } from "@/services/businessService";
import type { CloudProduct } from "@/services/productService";
import { useCashierFilterStore } from "@/store/useCashierFilterStore";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ userId: "11111111-1111-4111-8111-111111111111" }),
}));

jest.mock("@/hooks/useSettings", () => {
  const { DEFAULT_APP_SETTINGS } = jest.requireActual("@/types/settings");

  return {
    useSettings: () => ({
      ...DEFAULT_APP_SETTINGS,
      loading: false,
      storageError: null,
    }),
  };
});

jest.mock("@/services/businessService");

// Counts how many times each card's picture is drawn.

const mockDrawn = jest.fn();

jest.mock("@/components/ProductAvatar", () => ({
  __esModule: true,
  default: ({ name }: { name: string }) => {
    mockDrawn(name);
    return null;
  },
}));

const loadSnapshot = jest.mocked(getBusinessSnapshot);

const row = (
  id: string,
  name: string,
  category: string,
  stock = 10,
): CloudProduct => ({
  id,
  shop_id: "shop",
  name,
  category,
  selling_price: 25,
  unit_cost: 10,
  stock,
  threshold: 3,
  image_path: null,
  is_archived: false,
  created_at: "2027-01-01T00:00:00Z",
  updated_at: "2027-01-01T00:00:00Z",
});

const threeProducts = {
  shopId: "shop",
  sales: [],
  products: [
    row("tea", "Milk Tea", "Drinks"),
    row("bun", "Coffee Bun", "Food"),
    row("pen", "Pen", "Item"),
  ],
};

const showCashier = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <BusinessProvider>
        <CashierScreen />
      </BusinessProvider>
    </QueryClientProvider>,
  );

beforeEach(() => {
  queryClient.clear();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  useCashierFilterStore.getState().clear();
  loadSnapshot.mockReset();
  mockDrawn.mockClear();
});

describe("Cashier screen", () => {
  it("shows an error, then the products after Try again", async () => {
    loadSnapshot.mockRejectedValueOnce(new Error("No internet connection."));
    loadSnapshot.mockResolvedValueOnce(threeProducts);

    await showCashier();

    expect(
      await screen.findByText("No internet connection."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Milk Tea")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Milk Tea")).toBeOnTheScreen();
    expect(screen.queryByText("No internet connection.")).toBeNull();
  });

  it("filters the products and clears the filters", async () => {
    loadSnapshot.mockResolvedValue(threeProducts);
    await showCashier();
    await screen.findByText("3 products found");

    await fireEvent.press(screen.getByRole("button", { name: "Food" }));
    expect(screen.getByText("1 product found")).toBeOnTheScreen();
    expect(screen.getByText("Coffee Bun")).toBeOnTheScreen();
    expect(screen.queryByText("Milk Tea")).toBeNull();

    await fireEvent.changeText(
      screen.getByLabelText("Search products"),
      "tea",
    );
    expect(screen.getByText("No products found")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("3 products found")).toBeOnTheScreen();
  });

  it("redraws only the card that was added to the cart", async () => {
    loadSnapshot.mockResolvedValue(threeProducts);
    await showCashier();
    await screen.findByText("Milk Tea");
    mockDrawn.mockClear();

    await fireEvent.press(
      screen.getByRole("button", { name: "Add Milk Tea to cart" }),
    );

    expect(
      screen.getByRole("button", { name: "Open cart, 1 items" }),
    ).toBeOnTheScreen();
    expect(mockDrawn.mock.calls).toEqual([["Milk Tea"]]);
  });

  it("does not draw a long product list all at once", async () => {
    const products = Array.from({ length: 200 }, (_, index) =>
      row(`p${index}`, `Product ${index}`, "Item"),
    );
    loadSnapshot.mockResolvedValue({ shopId: "shop", sales: [], products });

    await showCashier();
    await screen.findByText("200 products found");

    expect(screen.getByText("Product 0")).toBeOnTheScreen();
    expect(screen.queryByText("Product 199")).toBeNull();
  });
});
