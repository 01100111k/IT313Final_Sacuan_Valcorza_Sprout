import { fireEvent, render, screen } from "@testing-library/react-native";

import CashierProductCard from "@/components/CashierProductCard";
import type { Product } from "@/types/product";

const tea: Product = {
  id: "tea",
  name: "Milk Tea",
  category: "Drinks",
  sellingPrice: 45,
  unitCost: 20,
  stock: 2,
  threshold: 5,
  imageUri: null,
};

describe("CashierProductCard", () => {
  it("shows the product and reports which one was added", async () => {
    const onAdd = jest.fn();
    await render(<CashierProductCard product={tea} onAdd={onAdd} />);

    expect(screen.getByText("Milk Tea")).toBeOnTheScreen();
    expect(screen.getByText("2 in stock")).toBeOnTheScreen();
    expect(screen.getByText(/45\.00/)).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Add Milk Tea to cart" }),
    );

    expect(onAdd).toHaveBeenCalledWith("tea");
  });

  it("cannot be added when all stock is in the cart", async () => {
    const onAdd = jest.fn();
    await render(
      <CashierProductCard product={tea} quantity={2} onAdd={onAdd} />,
    );

    const button = screen.getByRole("button", { name: "Add Milk Tea to cart" });
    expect(button).toBeDisabled();

    await fireEvent.press(button);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("says when the product is sold out", async () => {
    await render(
      <CashierProductCard product={{ ...tea, stock: 0 }} onAdd={jest.fn()} />,
    );

    expect(screen.getByText("Out of stock")).toBeOnTheScreen();
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
