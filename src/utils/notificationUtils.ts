import type { Product } from "../types/product";

import type {
    AppNotification,
    NotificationFilter,
    NotificationPreferences,
    NotificationPriority,
    NotificationSummary,
    NotificationType,
    StockAlertCondition,
} from "../types/notification";

import { DEFAULT_NOTIFICATION_PREFERENCES } from "../types/notification";

// Determine the current stock condition.

export function getStockAlertCondition(product: Product): StockAlertCondition {
  if (product.stock <= 0) {
    return "out_of_stock";
  }

  if (product.stock <= product.threshold) {
    return "low_stock";
  }

  return "healthy";
}

// Get the notification type.

export function getStockNotificationType(
  product: Product,
): NotificationType | null {
  const condition = getStockAlertCondition(product);

  if (condition === "healthy") {
    return null;
  }

  return condition;
}

// Get the notification priority.

export function getNotificationPriority(
  type: NotificationType,
): NotificationPriority {
  return type === "out_of_stock" ? "critical" : "warning";
}

// Get the notification title.

export function getNotificationTitle(type: NotificationType): string {
  return type === "out_of_stock" ? "Out of stock" : "Low stock alert";
}

// Generate the notification message.

export function getNotificationMessage(
  product: Product,
  type: NotificationType,
): string {
  if (type === "out_of_stock") {
    return `${product.name} is out of stock. Restock this product to continue selling.`;
  }

  const unit = product.stock === 1 ? "unit" : "units";

  return `${product.name} has only ${product.stock} ${unit} remaining. Consider restocking soon.`;
}

// Check notification preferences.

export function isNotificationTypeEnabled(
  type: NotificationType,
  preferences: NotificationPreferences,
): boolean {
  if (!preferences.enabled) {
    return false;
  }

  if (type === "low_stock") {
    return preferences.lowStockEnabled;
  }

  return preferences.outOfStockEnabled;
}

// Create a unique notification ID.

function createNotificationId(productId: string, date: Date): string {
  const randomPart = Math.random().toString(36).slice(2, 10);

  return `NTF-${productId}-${date.getTime()}-${randomPart}`;
}

// Create a new stock notification.

export function createStockNotification(
  product: Product,
  date: Date = new Date(),
): AppNotification | null {
  const type = getStockNotificationType(product);

  if (!type) {
    return null;
  }

  const timestamp = date.toISOString();

  return {
    id: createNotificationId(product.id, date),

    type,

    priority: getNotificationPriority(type),

    status: "active",

    title: getNotificationTitle(type),

    message: getNotificationMessage(product, type),

    productId: product.id,

    productName: product.name,

    category: product.category,

    imageUri: product.imageUri,

    stock: product.stock,

    threshold: product.threshold,

    isRead: false,

    createdAt: timestamp,

    updatedAt: timestamp,

    readAt: null,

    resolvedAt: null,
  };
}

// Resolve an existing notification.

export function resolveNotification(
  notification: AppNotification,
  date: Date = new Date(),
): AppNotification {
  if (notification.status === "resolved") {
    return notification;
  }

  const timestamp = date.toISOString();

  return {
    ...notification,

    status: "resolved",

    isRead: true,

    readAt: notification.readAt ?? timestamp,

    updatedAt: timestamp,

    resolvedAt: timestamp,
  };
}

// Update an existing stock notification.

export function updateStockNotification(
  notification: AppNotification,
  product: Product,
  date: Date = new Date(),
): AppNotification {
  const type = getStockNotificationType(product);

  if (!type) {
    return resolveNotification(notification, date);
  }

  const title = getNotificationTitle(type);

  const message = getNotificationMessage(product, type);

  const priority = getNotificationPriority(type);

  // Avoid unnecessary updates.

  const hasChanges =
    notification.type !== type ||
    notification.priority !== priority ||
    notification.title !== title ||
    notification.message !== message ||
    notification.productName !== product.name ||
    notification.category !== product.category ||
    notification.imageUri !== product.imageUri ||
    notification.stock !== product.stock ||
    notification.threshold !== product.threshold ||
    notification.status !== "active";

  if (!hasChanges) {
    return notification;
  }

  // A low-stock alert becoming an
  // out-of-stock alert is more urgent.

  const becameCritical =
    notification.type !== "out_of_stock" && type === "out_of_stock";

  const reactivated = notification.status === "resolved";

  const shouldMarkUnread = becameCritical || reactivated;

  return {
    ...notification,

    type,

    priority,

    status: "active",

    title,

    message,

    productName: product.name,

    category: product.category,

    imageUri: product.imageUri,

    stock: product.stock,

    threshold: product.threshold,

    isRead: shouldMarkUnread ? false : notification.isRead,

    readAt: shouldMarkUnread ? null : notification.readAt,

    updatedAt: date.toISOString(),

    resolvedAt: null,
  };
}

// Synchronize notifications with
// the current product inventory.

export function synchronizeStockNotifications(
  products: Product[],

  notifications: AppNotification[],

  preferences: NotificationPreferences = DEFAULT_NOTIFICATION_PREFERENCES,

  date: Date = new Date(),
): AppNotification[] {
  const productMap = new Map(products.map((product) => [product.id, product]));

  const activeProductIds = new Set<string>();

  let changed = false;

  // Update existing notifications.

  const nextNotifications = notifications.map((notification) => {
    if (notification.status === "resolved") {
      return notification;
    }

    const product = productMap.get(notification.productId);

    // Resolve alerts for deleted products.

    if (!product) {
      changed = true;

      return resolveNotification(notification, date);
    }

    const type = getStockNotificationType(product);

    // Resolve alerts for healthy stock.

    if (!type) {
      changed = true;

      return resolveNotification(notification, date);
    }

    // Resolve disabled notification types.

    if (!isNotificationTypeEnabled(type, preferences)) {
      changed = true;

      return resolveNotification(notification, date);
    }

    // Prevent duplicate active alerts.

    if (activeProductIds.has(product.id)) {
      changed = true;

      return resolveNotification(notification, date);
    }

    activeProductIds.add(product.id);

    const updated = updateStockNotification(notification, product, date);

    if (updated !== notification) {
      changed = true;
    }

    return updated;
  });

  // Create notifications for products
  // without an existing active alert.

  products.forEach((product) => {
    if (activeProductIds.has(product.id)) {
      return;
    }

    const type = getStockNotificationType(product);

    if (!type) {
      return;
    }

    if (!isNotificationTypeEnabled(type, preferences)) {
      return;
    }

    const notification = createStockNotification(product, date);

    if (notification) {
      nextNotifications.push(notification);

      activeProductIds.add(product.id);

      changed = true;
    }
  });

  // Preserve the original array when
  // nothing changed to avoid unnecessary
  // state updates and storage writes.

  return changed ? nextNotifications : notifications;
}

// Mark one notification as read.

export function markNotificationAsRead(
  notifications: AppNotification[],

  notificationId: string,

  date: Date = new Date(),
): AppNotification[] {
  let changed = false;

  const timestamp = date.toISOString();

  const nextNotifications = notifications.map((notification) => {
    if (notification.id !== notificationId || notification.isRead) {
      return notification;
    }

    changed = true;

    return {
      ...notification,

      isRead: true,

      readAt: timestamp,
    };
  });

  return changed ? nextNotifications : notifications;
}

// Mark all active notifications as read.

export function markAllNotificationsAsRead(
  notifications: AppNotification[],

  date: Date = new Date(),
): AppNotification[] {
  let changed = false;

  const timestamp = date.toISOString();

  const nextNotifications = notifications.map((notification) => {
    if (notification.isRead || notification.status !== "active") {
      return notification;
    }

    changed = true;

    return {
      ...notification,

      isRead: true,

      readAt: timestamp,
    };
  });

  return changed ? nextNotifications : notifications;
}

// Sort notifications.
//
// Unread notifications appear first.
// Critical alerts appear before warnings.
// Newer alerts appear before older alerts.

export function sortNotifications(
  notifications: AppNotification[],
): AppNotification[] {
  return [...notifications].sort((first, second) => {
    if (first.isRead !== second.isRead) {
      return first.isRead ? 1 : -1;
    }

    if (first.priority !== second.priority) {
      return first.priority === "critical" ? -1 : 1;
    }

    return (
      new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime()
    );
  });
}

// Filter active notifications.

export function filterNotifications(
  notifications: AppNotification[],

  filter: NotificationFilter = "all",
): AppNotification[] {
  const activeNotifications = notifications.filter(
    (notification) => notification.status === "active",
  );

  const filtered =
    filter === "unread"
      ? activeNotifications.filter((notification) => !notification.isRead)
      : activeNotifications;

  return sortNotifications(filtered);
}

// Calculate notification summary.

export function getNotificationSummary(
  notifications: AppNotification[],
): NotificationSummary {
  const active = notifications.filter(
    (notification) => notification.status === "active",
  );

  const unreadCount = active.filter(
    (notification) => !notification.isRead,
  ).length;

  return {
    totalCount: active.length,

    unreadCount,

    readCount: active.length - unreadCount,

    lowStockCount: active.filter(
      (notification) => notification.type === "low_stock",
    ).length,

    outOfStockCount: active.filter(
      (notification) => notification.type === "out_of_stock",
    ).length,

    resolvedCount: notifications.filter(
      (notification) => notification.status === "resolved",
    ).length,
  };
}

// Find a notification using its ID.

export function findNotificationById(
  notifications: AppNotification[],

  notificationId: string,
): AppNotification | undefined {
  return notifications.find(
    (notification) => notification.id === notificationId,
  );
}

// Find an active notification
// associated with a product.

export function findActiveProductNotification(
  notifications: AppNotification[],

  productId: string,
): AppNotification | undefined {
  return notifications.find(
    (notification) =>
      notification.productId === productId && notification.status === "active",
  );
}

// Format notification timestamps.

export function formatNotificationTime(
  value: string,

  referenceDate: Date = new Date(),
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime()) || Number.isNaN(referenceDate.getTime())) {
    return "Unknown time";
  }

  const difference = Math.max(0, referenceDate.getTime() - date.getTime());

  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
