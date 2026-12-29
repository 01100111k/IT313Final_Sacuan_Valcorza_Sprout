import type {
    ReceiptSettings,
    ReceiptSettingsUpdate,
    ShopDetails,
    ShopDetailsUpdate,
} from "../types/settings";

// ========================================
// FORM TYPES
// ========================================

export type ShopFormValues = {
  name: string;
  address: string;
  contactNumber: string;
  email: string;
};

export type ShopFormErrors = Partial<Record<keyof ShopFormValues, string>>;

export type ReceiptFormValues = {
  showShopAddress: boolean;
  showContactNumber: boolean;
  showShopEmail: boolean;
  showSellerName: boolean;
  footerMessage: string;
};

export type ReceiptFormErrors = Partial<
  Record<keyof ReceiptFormValues, string>
>;

// ========================================
// VALIDATION LIMITS
// ========================================

export const SHOP_LIMITS = {
  minNameLength: 2,
  maxNameLength: 80,
  maxAddressLength: 200,
  maxContactLength: 30,
  maxEmailLength: 254,
} as const;

export const RECEIPT_LIMITS = {
  maxFooterLength: 200,
} as const;

// ========================================
// NORMALIZATION UTILITIES
// ========================================

// Remove unnecessary whitespace.

export function normalizeShopText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

// Normalize shop email.

export function normalizeShopEmail(value: string): string {
  return value.trim().toLowerCase();
}

// Normalize contact number.

export function normalizeShopContact(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

// Normalize receipt footer while
// preserving intentional line breaks.

export function normalizeReceiptFooter(value: string): string {
  return value.replace(/\r\n/g, "\n").trim();
}

// ========================================
// SHOP VALIDATION HELPERS
// ========================================

// Check email format.

export function isValidShopEmail(email: string): boolean {
  const normalized = normalizeShopEmail(email);

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

// Check local or international
// business contact numbers.

export function isValidShopContact(contactNumber: string): boolean {
  const normalized = normalizeShopContact(contactNumber);

  if (!normalized) {
    return true;
  }

  // Allow digits, spaces, parentheses,
  // hyphens, and an optional leading +.

  if (!/^\+?[\d\s()-]+$/.test(normalized)) {
    return false;
  }

  const digits = normalized.replace(/\D/g, "");

  return digits.length >= 7 && digits.length <= 15;
}

// ========================================
// SHOP FORM CONVERSION
// ========================================

// Convert saved shop details
// into editable form values.

export function toShopFormValues(shop: ShopDetails): ShopFormValues {
  return {
    name: shop.name,
    address: shop.address,
    contactNumber: shop.contactNumber,
    email: shop.email,
  };
}

// Normalize all shop form fields.

export function normalizeShopForm(values: ShopFormValues): ShopFormValues {
  return {
    name: normalizeShopText(values.name),

    address: normalizeShopText(values.address),

    contactNumber: normalizeShopContact(values.contactNumber),

    email: normalizeShopEmail(values.email),
  };
}

// ========================================
// SHOP FORM VALIDATION
// ========================================

export function validateShopForm(values: ShopFormValues): ShopFormErrors {
  const errors: ShopFormErrors = {};

  const normalized = normalizeShopForm(values);

  // Shop name.

  if (!normalized.name) {
    errors.name = "Please enter your shop name.";
  } else if (normalized.name.length < SHOP_LIMITS.minNameLength) {
    errors.name = "Shop name must contain at least 2 characters.";
  } else if (normalized.name.length > SHOP_LIMITS.maxNameLength) {
    errors.name = "Shop name must not exceed 80 characters.";
  } else if (!/[\p{L}\p{N}]/u.test(normalized.name)) {
    errors.name = "Please enter a valid shop name.";
  }

  // Optional shop address.

  if (normalized.address.length > SHOP_LIMITS.maxAddressLength) {
    errors.address = "Shop address must not exceed 200 characters.";
  }

  // Optional contact number.

  if (normalized.contactNumber) {
    if (normalized.contactNumber.length > SHOP_LIMITS.maxContactLength) {
      errors.contactNumber = "Contact number must not exceed 30 characters.";
    } else if (!isValidShopContact(normalized.contactNumber)) {
      errors.contactNumber = "Please enter a valid contact number.";
    }
  }

  // Optional shop email.

  if (normalized.email) {
    if (normalized.email.length > SHOP_LIMITS.maxEmailLength) {
      errors.email = "Email must not exceed 254 characters.";
    } else if (!isValidShopEmail(normalized.email)) {
      errors.email = "Please enter a valid email address.";
    }
  }

  return errors;
}

// Check whether validation failed.

export function hasShopFormErrors(errors: ShopFormErrors): boolean {
  return Object.values(errors).some(Boolean);
}

// Check whether the shop was modified.

export function hasShopChanges(
  values: ShopFormValues,
  shop: ShopDetails,
): boolean {
  const current = normalizeShopForm(values);

  const original = normalizeShopForm(toShopFormValues(shop));

  return (
    current.name !== original.name ||
    current.address !== original.address ||
    current.contactNumber !== original.contactNumber ||
    current.email !== original.email
  );
}

// Convert validated values into
// a SettingsContext update.

export function toShopDetailsUpdate(values: ShopFormValues): ShopDetailsUpdate {
  const errors = validateShopForm(values);

  if (hasShopFormErrors(errors)) {
    throw new Error(
      errors.name ||
        errors.address ||
        errors.contactNumber ||
        errors.email ||
        "Please check your shop information.",
    );
  }

  return normalizeShopForm(values);
}

// ========================================
// RECEIPT FORM CONVERSION
// ========================================

export function toReceiptFormValues(
  receipt: ReceiptSettings,
): ReceiptFormValues {
  return {
    showShopAddress: receipt.showShopAddress,

    showContactNumber: receipt.showContactNumber,

    showShopEmail: receipt.showShopEmail,

    showSellerName: receipt.showSellerName,

    footerMessage: receipt.footerMessage,
  };
}

// ========================================
// RECEIPT FORM VALIDATION
// ========================================

export function validateReceiptForm(
  values: ReceiptFormValues,
): ReceiptFormErrors {
  const errors: ReceiptFormErrors = {};

  const footer = normalizeReceiptFooter(values.footerMessage);

  if (footer.length > RECEIPT_LIMITS.maxFooterLength) {
    errors.footerMessage = "Receipt footer must not exceed 200 characters.";
  }

  if (typeof values.showShopAddress !== "boolean") {
    errors.showShopAddress = "Invalid address preference.";
  }

  if (typeof values.showContactNumber !== "boolean") {
    errors.showContactNumber = "Invalid contact preference.";
  }

  if (typeof values.showShopEmail !== "boolean") {
    errors.showShopEmail = "Invalid email preference.";
  }

  if (typeof values.showSellerName !== "boolean") {
    errors.showSellerName = "Invalid seller name preference.";
  }

  return errors;
}

// Check whether receipt validation failed.

export function hasReceiptFormErrors(errors: ReceiptFormErrors): boolean {
  return Object.values(errors).some(Boolean);
}

// Check whether receipt settings changed.

export function hasReceiptChanges(
  values: ReceiptFormValues,
  receipt: ReceiptSettings,
): boolean {
  return (
    values.showShopAddress !== receipt.showShopAddress ||
    values.showContactNumber !== receipt.showContactNumber ||
    values.showShopEmail !== receipt.showShopEmail ||
    values.showSellerName !== receipt.showSellerName ||
    normalizeReceiptFooter(values.footerMessage) !==
      normalizeReceiptFooter(receipt.footerMessage)
  );
}

// Convert validated receipt settings
// into a SettingsContext update.

export function toReceiptSettingsUpdate(
  values: ReceiptFormValues,
): ReceiptSettingsUpdate {
  const errors = validateReceiptForm(values);

  if (hasReceiptFormErrors(errors)) {
    throw new Error(
      Object.values(errors).find(Boolean) ||
        "Please check your receipt settings.",
    );
  }

  return {
    showShopAddress: values.showShopAddress,

    showContactNumber: values.showContactNumber,

    showShopEmail: values.showShopEmail,

    showSellerName: values.showSellerName,

    footerMessage: normalizeReceiptFooter(values.footerMessage),
  };
}
