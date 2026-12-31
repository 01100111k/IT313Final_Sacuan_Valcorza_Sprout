import { useCallback, useMemo, useRef, useState } from "react";

import { Alert } from "react-native";

import type { Sale } from "@/types/sale";

import { useSettings } from "@/hooks/useSettings";

import { shareReceipt } from "@/services/receiptService";

import { createReceiptCustomization } from "@/utils/receipt";

type TransactionView = "none" | "details" | "receipt";

type UseTransactionDetailsOptions = {
  shopName?: string;
};

export default function useTransactionDetails(
  _options: UseTransactionDetailsOptions = {},
) {
  // Retrieve the saved receipt customization.

  const {
    shop,
    receipt,
    profile,
    loading: settingsLoading,
    storageError: settingsError,
  } = useSettings();

  // Generate customer-visible receipt information.

  const customization = useMemo(
    () => createReceiptCustomization(shop, receipt, profile),
    [shop, receipt, profile],
  );

  // Selected transaction.

  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  // Current transaction view.

  const [activeView, setActiveView] = useState<TransactionView>("none");

  // Receipt sharing state.

  const [sharing, setSharing] = useState(false);

  const sharingRef = useRef(false);

  // Open the selected transaction.

  const openTransaction = useCallback((sale: Sale) => {
    if (sharingRef.current) {
      return;
    }

    setSelectedSale(sale);

    setActiveView("details");
  }, []);

  // Close transaction details.

  const closeTransaction = useCallback(() => {
    if (sharingRef.current) {
      return;
    }

    setActiveView("none");
  }, []);

  // Open the customer receipt.

  const openReceipt = useCallback((sale: Sale) => {
    if (sharingRef.current) {
      return;
    }

    setSelectedSale(sale);

    setActiveView("receipt");
  }, []);

  // Return to transaction details.

  const closeReceipt = useCallback(() => {
    if (sharingRef.current) {
      return;
    }

    setActiveView((currentView) =>
      currentView === "receipt" ? "details" : currentView,
    );
  }, []);

  // Generate and share a historical receipt
  // using the current saved customization.

  const handleShareReceipt = useCallback(
    async (sale: Sale) => {
      if (sharingRef.current) {
        return;
      }

      // Prevent sharing before settings
      // have finished loading.

      if (settingsLoading) {
        Alert.alert(
          "Loading settings",
          "Please wait while your receipt settings are loaded.",
        );

        return;
      }

      // Prevent sharing incorrect or
      // unavailable customization.

      if (settingsError) {
        Alert.alert(
          "Receipt settings unavailable",
          "Please open Settings and try loading your saved settings again.",
        );

        return;
      }

      sharingRef.current = true;

      setSharing(true);

      try {
        await shareReceipt(sale, customization);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Something went wrong while sharing the receipt.";

        Alert.alert("Unable to share receipt", message);
      } finally {
        sharingRef.current = false;

        setSharing(false);
      }
    },
    [customization, settingsLoading, settingsError],
  );

  // Reset transaction navigation.

  const resetTransactionDetails = useCallback(() => {
    if (sharingRef.current) {
      return;
    }

    setActiveView("none");

    setSelectedSale(null);
  }, []);

  // Expose transaction state and actions.

  return {
    selectedSale,

    activeView,

    detailsVisible: activeView === "details" && selectedSale !== null,

    receiptVisible: activeView === "receipt" && selectedSale !== null,

    sharing,

    openTransaction,

    closeTransaction,

    openReceipt,

    closeReceipt,

    handleShareReceipt,

    resetTransactionDetails,
  };
}
