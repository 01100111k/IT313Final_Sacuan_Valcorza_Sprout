import TransactionDetailsModal from "@/components/TransactionDetailsModal";

import ReceiptModal from "@/components/ReceiptModal";

import type useTransactionDetails from "@/hooks/useTransactionDetails";

type TransactionDetailsControllerProps = {
  controller: ReturnType<typeof useTransactionDetails>;

  shopName?: string;
};

export default function TransactionDetailsController({
  controller,
  shopName,
}: TransactionDetailsControllerProps) {
  const {
    selectedSale,
    detailsVisible,
    receiptVisible,
    sharing,
    closeTransaction,
    openReceipt,
    closeReceipt,
    handleShareReceipt,
  } = controller;

  if (!selectedSale) {
    return null;
  }

  return (
    <>
      {/* Seller transaction information */}

      {detailsVisible && (
        <TransactionDetailsModal
          visible={detailsVisible}
          sale={selectedSale}
          onClose={closeTransaction}
          onViewReceipt={openReceipt}
          onShareReceipt={handleShareReceipt}
          sharing={sharing}
        />
      )}

      {/* Historical customer receipt */}

      {receiptVisible && (
        <ReceiptModal
          visible={receiptVisible}
          sale={selectedSale}
          shopName={shopName}
          mode="history"
          onClose={closeReceipt}
        />
      )}
    </>
  );
}
