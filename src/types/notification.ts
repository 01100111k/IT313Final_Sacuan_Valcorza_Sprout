import type { ProductCategory } from "@/types/product";

// Available notification types.

export type NotificationType = "low_stock" | "out_of_stock";

// Notification filter options.

export type NotificationFilter = "all" | "unread";

// Notification priority levels.

export type NotificationPriority = "warning" | "critical";

// Notification status.

export type NotificationStatus = "active" | "resolved";

// Product stock condition.

export type StockAlertCondition = "healthy" | "low_stock" | "out_of_stock";

// Main notification structure.

export type AppNotification = {
  id: string;

  type: NotificationType;

  priority: NotificationPriority;

  status: NotificationStatus;

  title: string;

  message: string;

  productId: string;

  productName: string;

  category: ProductCategory;

  imageUri: string | null;

  stock: number;

  threshold: number;

  isRead: boolean;

  createdAt: string;

  updatedAt: string;

  readAt: string | null;

  resolvedAt: string | null;
};

// Notification summary.

export type NotificationSummary = {
  totalCount: number;

  unreadCount: number;

  readCount: number;

  lowStockCount: number;

  outOfStockCount: number;

  resolvedCount: number;
};

// Notification preferences.
//
// These will be connected to Settings
// in a later implementation step.

export type NotificationPreferences = {
  enabled: boolean;

  lowStockEnabled: boolean;

  outOfStockEnabled: boolean;
};

// Default notification preferences.

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  enabled: true,

  lowStockEnabled: true,

  outOfStockEnabled: true,
};
