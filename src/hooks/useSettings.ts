import { useMemo } from "react";

import { useSettingsContext } from "../context/SettingsContext";

import { APP_INFORMATION } from "../types/settings";

// Custom hook for application settings.

export function useSettings() {
  const {
    settings,
    profile,
    shop,
    receipt,
    business,

    loading,
    saving,
    storageError,

    updateProfile,
    updateShopDetails,
    updateReceiptSettings,
    updateBusinessSettings,
    resetBusinessSettings,
    retryLoading,
  } = useSettingsContext();

  // Prepare display values.

  const displayValues = useMemo(() => {
    const sellerName = profile.name.trim() || "Seller";

    const firstName = sellerName.split(/\s+/)[0];

    const shopName = shop.name.trim() || "Your campus shop";

    const initials = sellerName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase();

    const hasProfileImage = Boolean(profile.avatarUri);

    const hasShopAddress = shop.address.trim().length > 0;

    const hasShopContact = shop.contactNumber.trim().length > 0;

    const hasShopEmail = shop.email.trim().length > 0;

    return {
      sellerName,

      firstName,

      shopName,

      initials,

      hasProfileImage,

      hasShopAddress,

      hasShopContact,

      hasShopEmail,

      currencyLabel: "PHP – Philippine Peso",

      currencySymbol: "₱",

      paymentMethodLabel: "Cash",

      thresholdLabel: `${business.defaultLowStockThreshold} ${
        business.defaultLowStockThreshold === 1 ? "unit" : "units"
      }`,
    };
  }, [profile, shop, business]);

  // Determine whether settings can be edited.

  const isReady = !loading && !storageError;

  const canEdit = isReady && !saving;

  return {
    // Complete settings.

    settings,

    profile,

    shop,

    receipt,

    business,

    // Application information.

    appName: APP_INFORMATION.name,

    appVersion: APP_INFORMATION.version,

    appTagline: APP_INFORMATION.tagline,

    appDescription: APP_INFORMATION.description,

    // Display values.

    ...displayValues,

    defaultLowStockThreshold: business.defaultLowStockThreshold,

    // State.

    loading,

    saving,

    storageError,

    isReady,

    canEdit,

    // Update actions.

    updateProfile,

    updateShopDetails,

    updateReceiptSettings,

    updateBusinessSettings,

    resetBusinessSettings,

    retryLoading,
  };
}

export default useSettings;
