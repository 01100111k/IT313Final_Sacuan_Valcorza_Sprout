import type { ProfileUpdate, SellerProfile } from "../types/settings";

// Profile form values.

export type ProfileFormValues = {
  name: string;

  avatarUri: string | null;
};

// Profile validation errors.

export type ProfileFormErrors = Partial<
  Record<keyof ProfileFormValues, string>
>;

// Profile validation limits.

export const PROFILE_LIMITS = {
  minNameLength: 2,

  maxNameLength: 50,
} as const;

// Normalize the seller's name.

export function normalizeProfileName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

// Normalize the profile image URI.

export function normalizeProfileAvatar(
  avatarUri: string | null,
): string | null {
  if (typeof avatarUri !== "string") {
    return null;
  }

  const normalized = avatarUri.trim();

  return normalized || null;
}

// Convert a saved profile into form values.

export function toProfileFormValues(profile: SellerProfile): ProfileFormValues {
  return {
    name: profile.name,

    avatarUri: profile.avatarUri,
  };
}

// Validate the seller profile form.

export function validateProfileForm(
  values: ProfileFormValues,
): ProfileFormErrors {
  const errors: ProfileFormErrors = {};

  const name = normalizeProfileName(values.name);

  // Validate the seller's name.

  if (!name) {
    errors.name = "Please enter your name.";
  } else if (name.length < PROFILE_LIMITS.minNameLength) {
    errors.name = "Your name must contain at least 2 characters.";
  } else if (name.length > PROFILE_LIMITS.maxNameLength) {
    errors.name = "Your name must not exceed 50 characters.";
  } else if (!/\p{L}/u.test(name)) {
    errors.name = "Please enter a valid name.";
  }

  // Validate the optional profile image.

  if (
    values.avatarUri !== null &&
    (typeof values.avatarUri !== "string" || !values.avatarUri.trim())
  ) {
    errors.avatarUri = "Please select a valid profile photo.";
  }

  return errors;
}

// Check whether the profile form has errors.

export function hasProfileFormErrors(errors: ProfileFormErrors): boolean {
  return Object.values(errors).some(Boolean);
}

// Check whether the profile was modified.

export function hasProfileChanges(
  values: ProfileFormValues,

  profile: SellerProfile,
): boolean {
  return (
    normalizeProfileName(values.name) !== normalizeProfileName(profile.name) ||
    normalizeProfileAvatar(values.avatarUri) !==
      normalizeProfileAvatar(profile.avatarUri)
  );
}

// Convert form values into a profile update.

export function toProfileUpdate(values: ProfileFormValues): ProfileUpdate {
  const errors = validateProfileForm(values);

  if (hasProfileFormErrors(errors)) {
    throw new Error(
      errors.name ||
        errors.avatarUri ||
        "Please check your profile information.",
    );
  }

  return {
    name: normalizeProfileName(values.name),

    avatarUri: normalizeProfileAvatar(values.avatarUri),
  };
}

// Get the seller's initials.

export function getProfileInitials(name: string): string {
  const normalized = normalizeProfileName(name);

  if (!normalized) {
    return "S";
  }

  return normalized
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] || "")
    .join("")
    .toUpperCase();
}

// Get the seller's first name.

export function getProfileFirstName(name: string): string {
  const normalized = normalizeProfileName(name);

  return normalized.split(" ")[0] || "Seller";
}
