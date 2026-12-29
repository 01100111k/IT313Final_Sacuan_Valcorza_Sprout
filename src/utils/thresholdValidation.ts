import type { BusinessSettingsUpdate } from "../types/settings";

import { DEFAULT_BUSINESS_SETTINGS } from "../types/settings";

// Default threshold form values.

export type ThresholdFormValues = {
  threshold: string;
};

// Threshold validation errors.

export type ThresholdFormErrors = {
  threshold?: string;
};

// Supported threshold limits.

export const THRESHOLD_LIMITS = {
  min: 0,
  max: Number.MAX_SAFE_INTEGER,
  defaultValue: DEFAULT_BUSINESS_SETTINGS.defaultLowStockThreshold,
} as const;

// Convert a saved threshold into form values.

export function toThresholdFormValues(threshold: number): ThresholdFormValues {
  return {
    threshold: String(threshold),
  };
}

// Normalize threshold input.

export function normalizeThresholdInput(value: string): string {
  return value.trim();
}

// Validate an actual numeric threshold.

export function isValidThreshold(value: number): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= THRESHOLD_LIMITS.min &&
    value <= THRESHOLD_LIMITS.max
  );
}

// Parse threshold input safely.

export function parseThreshold(value: string): number | null {
  const normalized = normalizeThresholdInput(value);

  if (!/^\d+$/.test(normalized)) {
    return null;
  }

  const threshold = Number(normalized);

  return isValidThreshold(threshold) ? threshold : null;
}

// Validate threshold form values.

export function validateThresholdForm(
  values: ThresholdFormValues,
): ThresholdFormErrors {
  const errors: ThresholdFormErrors = {};

  const normalized = normalizeThresholdInput(values.threshold);

  if (!normalized) {
    errors.threshold = "Please enter a low-stock threshold.";

    return errors;
  }

  if (!/^\d+$/.test(normalized)) {
    errors.threshold = "Enter a whole number of zero or greater.";

    return errors;
  }

  if (parseThreshold(normalized) === null) {
    errors.threshold = "The threshold exceeds the supported limit.";
  }

  return errors;
}

// Check whether validation errors exist.

export function hasThresholdFormErrors(errors: ThresholdFormErrors): boolean {
  return Object.values(errors).some(Boolean);
}

// Check whether the threshold has changed.

export function hasThresholdChanges(
  values: ThresholdFormValues,
  originalThreshold: number,
): boolean {
  const threshold = parseThreshold(values.threshold);

  if (threshold === null) {
    return true;
  }

  return threshold !== originalThreshold;
}

// Convert valid form values into a business settings update.

export function toThresholdUpdate(
  values: ThresholdFormValues,
): BusinessSettingsUpdate {
  const threshold = parseThreshold(values.threshold);

  if (threshold === null) {
    throw new Error("Invalid low-stock threshold.");
  }

  return {
    defaultLowStockThreshold: threshold,
  };
}

// Format a threshold for display.

export function formatThresholdLabel(threshold: number): string {
  const safeThreshold = isValidThreshold(threshold)
    ? threshold
    : THRESHOLD_LIMITS.defaultValue;

  return `${safeThreshold} ${safeThreshold === 1 ? "unit" : "units"}`;
}
