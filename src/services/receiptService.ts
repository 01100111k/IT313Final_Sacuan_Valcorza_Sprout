import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { Sale } from "../types/sale";
import type { ReceiptCustomizationInput } from "../utils/receipt";
import { DEFAULT_SHOP_NAME, generateReceiptHtml } from "../utils/receipt";

async function createReceiptFile(
  sale: Sale,
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
) {
  const html = generateReceiptHtml(sale, customization);
  const result = await Print.printToFileAsync({ html, base64: true });
  if (!result.uri) {
    throw new Error("Unable to generate the PDF receipt.");
  }
  return result;
}

function getReceiptFileName(sale: Sale): string {
  const safeId = sale.id.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `Sprout-Receipt-${safeId}`;
}

async function getReceiptBase64(
  sale: Sale,
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): Promise<string> {
  const result = await createReceiptFile(sale, customization);
  const pdfBase64 =
    result.base64 ||
    (await FileSystem.readAsStringAsync(result.uri, {
      encoding: FileSystem.EncodingType.Base64,
    }));
  if (!pdfBase64) {
    throw new Error("The generated PDF is empty.");
  }
  return pdfBase64;
}

export async function generateReceiptPdf(
  sale: Sale,
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): Promise<string> {
  const pdfBase64 = await getReceiptBase64(sale, customization);
  const cacheDirectory = FileSystem.cacheDirectory;
  if (!cacheDirectory) {
    throw new Error("The cache directory is unavailable.");
  }
  const receiptDirectory = `${cacheDirectory}receipts/`;
  await FileSystem.makeDirectoryAsync(receiptDirectory, {
    intermediates: true,
  });
  const fileUri = `${receiptDirectory}${getReceiptFileName(sale)}.pdf`;
  await FileSystem.writeAsStringAsync(fileUri, pdfBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const fileInfo = await FileSystem.getInfoAsync(fileUri);
  if (!fileInfo.exists) {
    throw new Error("The receipt file could not be created.");
  }
  if (fileInfo.size === 0) {
    throw new Error("The receipt file is empty.");
  }
  return fileUri;
}

export async function shareReceipt(
  sale: Sale,
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error("Sharing is unavailable on this device.");
  }
  const fileUri = await generateReceiptPdf(sale, customization);
  await Sharing.shareAsync(fileUri, {
    mimeType: "application/pdf",
    dialogTitle: "Share Sprout receipt",
    UTI: "com.adobe.pdf",
  });
}

export async function saveReceipt(
  sale: Sale,
  customization: ReceiptCustomizationInput = DEFAULT_SHOP_NAME,
): Promise<boolean> {
  if (Platform.OS === "android") {
    const pdfBase64 = await getReceiptBase64(sale, customization);
    const permissions =
      await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permissions.granted) {
      return false;
    }
    const destinationUri =
      await FileSystem.StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        getReceiptFileName(sale),
        "application/pdf",
      );
    await FileSystem.writeAsStringAsync(destinationUri, pdfBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return true;
  }
  await shareReceipt(sale, customization);
  return false;
}
