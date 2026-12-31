import type { AppNotification, NotificationType } from "@/types/notification";
import { getNewStockAlerts, toSeenAlerts } from "@/utils/stockAlerts";

const alert = (type: NotificationType, isRead = false): AppNotification => ({
  id: "alert-1",
  type,
  isRead,
  priority: type === "low_stock" ? "warning" : "critical",
  status: "active",
  title: "Stock alert",
  message: "Milk Tea needs restocking.",
  productId: "tea",
  productName: "Milk Tea",
  category: "Drinks",
  imageUri: null,
  stock: type === "low_stock" ? 2 : 0,
  threshold: 5,
  createdAt: "2027-01-01T00:00:00Z",
  updatedAt: "2027-01-01T00:00:00Z",
  readAt: null,
  resolvedAt: null,
});

const low = alert("low_stock");
const soldOut = alert("out_of_stock");

describe("getNewStockAlerts", () => {
  it("announces an alert only the first time", () => {
    expect(getNewStockAlerts(toSeenAlerts([]), [low])).toEqual([low]);
    expect(getNewStockAlerts(toSeenAlerts([low]), [low])).toEqual([]);
  });

  it("announces again when low stock becomes out of stock", () => {
    expect(getNewStockAlerts(toSeenAlerts([low]), [soldOut])).toEqual([
      soldOut,
    ]);
  });

  it("stays silent when a sold-out product is partly restocked", () => {
    expect(getNewStockAlerts(toSeenAlerts([soldOut]), [low])).toEqual([]);
  });

  it("skips alerts the seller already read", () => {
    expect(
      getNewStockAlerts(toSeenAlerts([]), [alert("low_stock", true)]),
    ).toEqual([]);
  });
});
