import { supabase } from "@/lib/supabase";

import {
  hasProfileFormErrors,
  normalizeProfileName,
  validateProfileForm,
} from "@/utils/settingsValidation";

export type OnboardingAccount = {
  userId: string;
  email: string;
  onboardingCompleted: boolean;
};

// An error whose message is safe to show to the seller.

export class OnboardingAccountError extends Error {}

// Load the signed-in seller who is setting up a profile.

export async function getOnboardingAccount(): Promise<OnboardingAccount> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new OnboardingAccountError(
      "Unable to verify your session. Please retry or sign in again.",
    );
  }

  if (!user.email_confirmed_at || !user.email) {
    throw new OnboardingAccountError("Please verify your email first.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("name, onboarding_completed")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new OnboardingAccountError("Unable to load your seller profile.");
  }

  return {
    userId: user.id,
    email: user.email,
    onboardingCompleted: profile.onboarding_completed,
  };
}

export async function completeSellerOnboarding(
  name: string,
  notificationsEnabled: boolean,
  expectedUserId: string,
) {
  const cleanName = normalizeProfileName(name);

  const validationErrors = validateProfileForm({
    name: cleanName,
    avatarUri: null,
  });

  if (hasProfileFormErrors(validationErrors)) {
    throw new Error(validationErrors.name || "Invalid profile information.");
  }

  if (typeof notificationsEnabled !== "boolean") {
    throw new Error("Invalid notification preference.");
  }

  // Verify the expected seller account.

  const verifySeller = async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    if (!expectedUserId || user.id !== expectedUserId) {
      throw new Error("The seller session has changed. Please sign in again.");
    }

    if (!user.email_confirmed_at) {
      throw new Error("Please verify your email first.");
    }

    return user;
  };

  const user = await verifySeller();

  // Retrieve the seller profile.

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, onboarding_completed")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to retrieve your seller profile.");
  }

  if (profile.onboarding_completed) {
    throw new Error("Your onboarding is already completed.");
  }

  // Retrieve the seller's own shop.

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (shopError || !shop) {
    throw new Error("Unable to retrieve your shop.");
  }

  // Verify the account before saving preferences.

  await verifySeller();

  const { error: settingsError } = await supabase
    .from("business_settings")
    .update({
      notifications_enabled: notificationsEnabled,
    })
    .eq("shop_id", shop.id)
    .select("shop_id")
    .single();

  if (settingsError) {
    throw new Error("Unable to save your notification preferences.");
  }

  // Verify the account before completing onboarding.

  await verifySeller();

  const { data: updatedProfile, error: updateError } = await supabase
    .from("profiles")
    .update({
      name: cleanName,
      onboarding_completed: true,
    })
    .eq("id", user.id)
    .eq("onboarding_completed", false)
    .select("id, name, onboarding_completed")
    .single();

  if (updateError || !updatedProfile) {
    throw new Error("Unable to complete your seller profile.");
  }

  await verifySeller();

  return {
    userId: user.id,
    email: user.email ?? "",
    name: updatedProfile.name,
    shopId: shop.id,
    notificationsEnabled,
    onboardingCompleted: updatedProfile.onboarding_completed,
  };
}
