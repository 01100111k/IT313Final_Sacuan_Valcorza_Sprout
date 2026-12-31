import { act, fireEvent } from "@testing-library/react-native";
import { Tabs } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";
import { Text } from "react-native";

import ScreenErrorBoundary from "@/components/ScreenErrorBoundary";

let mockBroken = true;

function SometimesBrokenScreen() {
  if (mockBroken) throw new Error("secret technical detail");

  return <Text>Cashier is working</Text>;
}

describe("ScreenErrorBoundary", () => {
  it("keeps the tabs, hides technical details, and recovers", async () => {
    const logged = jest.spyOn(console, "error").mockImplementation(() => {});

    await renderRouter({
      _layout: {
        default: () => (
          <Tabs>
            <Tabs.Screen name="index" />
            <Tabs.Screen name="reports" />
          </Tabs>
        ),
        unstable_settings: { screenErrorBoundary: ScreenErrorBoundary },
      },
      index: SometimesBrokenScreen,
      reports: () => <Text>Reports are working</Text>,
    });
    await act(async () => {});

    expect(screen.getByText("Something went wrong")).toBeOnTheScreen();
    expect(screen.queryByText(/secret technical detail/)).toBeNull();
    expect(screen.getByText("reports")).toBeOnTheScreen();

    mockBroken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Cashier is working")).toBeOnTheScreen();
    logged.mockRestore();
  });
});
