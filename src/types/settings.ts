import type { NotificationPreferences } from "@/types/notification";

// Supported currency.

export type CurrencyCode = "PHP";

// Supported payment method.

export type PaymentMethod = "cash";

// Seller profile.

export type SellerProfile = {
  name: string;
  email: string;
  avatarUri: string | null;
};

// Business information.

export type ShopDetails = {
  name: string;
  address: string;
  contactNumber: string;
  email: string;
};

// Receipt customization.

export type ReceiptSettings = {
  showShopAddress: boolean;
  showContactNumber: boolean;
  showShopEmail: boolean;
  showSellerName: boolean;
  footerMessage: string;
};

// Business preferences.

export type BusinessSettings = {
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  defaultLowStockThreshold: number;
};

// Complete application settings.

export type AppSettings = {
  profile: SellerProfile;
  shop: ShopDetails;
  receipt: ReceiptSettings;
  business: BusinessSettings;
};

// Settings update types.

export type ProfileUpdate = Partial<SellerProfile>;

export type ShopDetailsUpdate = Partial<ShopDetails>;

export type ReceiptSettingsUpdate = Partial<ReceiptSettings>;

export type BusinessSettingsUpdate = Partial<BusinessSettings>;

export type NotificationSettingsUpdate = Partial<NotificationPreferences>;

// Default seller profile.

export const DEFAULT_SELLER_PROFILE: SellerProfile = {
  name: "Seller",
  email: "",
  avatarUri: null,
};

// Default business information.

export const DEFAULT_SHOP_DETAILS: ShopDetails = {
  name: "Your campus shop",
  address: "",
  contactNumber: "",
  email: "",
};

// Default receipt settings.

export const DEFAULT_RECEIPT_SETTINGS: ReceiptSettings = {
  showShopAddress: true,
  showContactNumber: true,
  showShopEmail: false,
  showSellerName: false,
  footerMessage: "Thank you for supporting our small business!",
};

// Default business preferences.

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  currency: "PHP",
  paymentMethod: "cash",
  defaultLowStockThreshold: 5,
};

// Complete default settings.

export const DEFAULT_APP_SETTINGS: AppSettings = {
  profile: {
    ...DEFAULT_SELLER_PROFILE,
  },

  shop: {
    ...DEFAULT_SHOP_DETAILS,
  },

  receipt: {
    ...DEFAULT_RECEIPT_SETTINGS,
  },

  business: {
    ...DEFAULT_BUSINESS_SETTINGS,
  },
};

// Application information.

export const APP_INFORMATION = {
  name: "Sprout",
  version: "1.0.0",
  tagline: "Small steps, big growth.",
  description:
    "A mobile point-of-sale and inventory management application designed for campus sellers.",
} as const;
