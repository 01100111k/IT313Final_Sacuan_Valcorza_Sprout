import { Product, ProductCategory } from "../types/product";

// Product form values.

export type ProductFormValues = {
  name: string;
  category: ProductCategory;
  sellingPrice: string;
  unitCost: string;
  stock: string;
  threshold: string;
  imageUri: string | null;
};

// Product form validation errors.

export type ProductFormErrors = Partial<
  Record<keyof ProductFormValues, string>
>;

// Default values for a new product.

export const initialProductFormValues: ProductFormValues = {
  name: "",
  category: "Food",
  sellingPrice: "",
  unitCost: "",
  stock: "",
  threshold: "5",
  imageUri: null,
};

// Convert an existing product into form values.
// Used when editing a product.

export function toProductFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,

    category: product.category,

    sellingPrice: product.sellingPrice.toFixed(2),

    unitCost: product.unitCost.toFixed(2),

    stock: String(product.stock),

    threshold: String(product.threshold),

    imageUri: product.imageUri || null,
  };
}

// Validate monetary amounts.

export function isValidMoney(value: string): boolean {
  const cleanedValue = value.trim();

  if (!cleanedValue) {
    return false;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleanedValue)) {
    return false;
  }

  const amount = Number(cleanedValue);

  return (
    Number.isFinite(amount) &&
    amount >= 0 &&
    Number.isSafeInteger(Math.round(amount * 100))
  );
}

// Validate whole numbers.

export function isValidWholeNumber(value: string): boolean {
  const cleanedValue = value.trim();

  if (!/^\d+$/.test(cleanedValue)) {
    return false;
  }

  const number = Number(cleanedValue);

  return Number.isSafeInteger(number) && number >= 0;
}

// Validate the complete product form.

export function validateProductForm(
  values: ProductFormValues,
): ProductFormErrors {
  const errors: ProductFormErrors = {};

  const name = values.name.trim().replace(/\s+/g, " ");

  // Product name.

  if (!name) {
    errors.name = "Product name is required.";
  } else if (name.length > 100) {
    errors.name = "Product name must not exceed 100 characters.";
  }

  // Category.

  if (!["Food", "Drinks", "Item"].includes(values.category)) {
    errors.category = "Please select a valid category.";
  }

  // Selling price.

  if (!values.sellingPrice.trim()) {
    errors.sellingPrice = "Selling price is required.";
  } else if (!isValidMoney(values.sellingPrice)) {
    errors.sellingPrice = "Enter a valid price with up to 2 decimal places.";
  } else if (Number(values.sellingPrice) <= 0) {
    errors.sellingPrice = "Selling price must be greater than zero.";
  }

  // Unit cost.

  if (!values.unitCost.trim()) {
    errors.unitCost = "Unit cost is required.";
  } else if (!isValidMoney(values.unitCost)) {
    errors.unitCost = "Enter a valid non-negative cost.";
  }

  // Stock quantity.

  if (!values.stock.trim()) {
    errors.stock = "Stock quantity is required.";
  } else if (!isValidWholeNumber(values.stock)) {
    errors.stock = "Enter a non-negative whole number.";
  }

  // Low-stock threshold.

  if (!values.threshold.trim()) {
    errors.threshold = "Low-stock threshold is required.";
  } else if (!isValidWholeNumber(values.threshold)) {
    errors.threshold = "Enter a non-negative whole number.";
  }

  return errors;
}

// Check if the form contains errors.

export function hasProductFormErrors(errors: ProductFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

// Calculate gross profit and profit margin.

export function calculateProductProfit(sellingPrice: string, unitCost: string) {
  if (
    !isValidMoney(sellingPrice) ||
    !isValidMoney(unitCost) ||
    Number(sellingPrice) <= 0
  ) {
    return {
      grossProfit: 0,
      profitMargin: 0,
      isLoss: false,
      isValid: false,
    };
  }

  const priceInCents = Math.round(Number(sellingPrice) * 100);

  const costInCents = Math.round(Number(unitCost) * 100);

  const profitInCents = priceInCents - costInCents;

  const grossProfit = profitInCents / 100;

  const profitMargin = (profitInCents / priceInCents) * 100;

  return {
    grossProfit,
    profitMargin,
    isLoss: grossProfit < 0,
    isValid: true,
  };
}

// Convert form values into product data.
// Used by both Add Product and Edit Product.

export function toProductInput(values: ProductFormValues) {
  const errors = validateProductForm(values);

  if (hasProductFormErrors(errors)) {
    throw new Error("Please correct the product information.");
  }

  return {
    name: values.name.trim().replace(/\s+/g, " "),

    category: values.category,

    sellingPrice: Math.round(Number(values.sellingPrice) * 100) / 100,

    unitCost: Math.round(Number(values.unitCost) * 100) / 100,

    stock: Number(values.stock),

    threshold: Number(values.threshold),

    imageUri: values.imageUri || null,
  };
}
