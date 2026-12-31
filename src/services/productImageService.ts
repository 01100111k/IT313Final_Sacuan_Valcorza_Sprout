import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Crypto from "expo-crypto";

import { supabase } from "../lib/supabase";
import type { Database } from "../types/database.types";

type ImageProductRow = Database["public"]["Tables"]["products"]["Row"];

const BUCKET = "product-images";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const PRODUCT_IMAGE_URL_SECONDS = 3600;

// Keep the original local picker and its managed file directory.
function getImageDirectory(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error("Local image storage is unavailable.");
  }

  return FileSystem.documentDirectory + "product-images/";
}

export function isManagedProductImage(uri: string | null | undefined): uri is string {
  if (!uri || !FileSystem.documentDirectory) return false;
  const directory = getImageDirectory();

  return (
    uri.startsWith(directory) &&
    /^product-[a-zA-Z0-9-]+[.]jpg$/.test(uri.slice(directory.length))
  );
}

export async function pickProductImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset?.base64) throw new Error("Unable to read the selected image.");

  const directory = getImageDirectory();
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true });

  const destinationUri = directory + "product-" + Crypto.randomUUID() + ".jpg";

  try {
    await FileSystem.writeAsStringAsync(destinationUri, asset.base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const fileInfo = await FileSystem.getInfoAsync(destinationUri);
    if (!fileInfo.exists || fileInfo.isDirectory || fileInfo.size === 0) {
      throw new Error("Unable to save the product image.");
    }

    return destinationUri;
  } catch (error) {
    await FileSystem.deleteAsync(destinationUri, { idempotent: true }).catch(() => undefined);
    throw error;
  }
}

// Preserve the existing public API. Signed URLs are never deleted by this local helper.
export async function deleteProductImage(imageUri: string | null): Promise<void> {
  if (!isManagedProductImage(imageUri)) return;

  try {
    await FileSystem.deleteAsync(imageUri, { idempotent: true });
  } catch (error) {
    console.warn("Unable to remove product image:", error);
  }
}

// Decode Base64 directly to an ArrayBuffer-compatible typed array.
// This avoids a separate package and avoids React Native Blob uploads.
function decodeImageBase64(value: string) {
  const base64 = value.replace(/\s/g, "");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

  if (!base64 || base64.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw new Error("Invalid image data.");
  }

  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  const size = (base64.length / 4) * 3 - padding;

  if (size <= 0 || size > MAX_IMAGE_BYTES) {
    throw new Error("Product images must be 5 MB or smaller.");
  }

  const bytes = new Uint8Array(size);
  let offset = 0;

  for (let i = 0; i < base64.length; i += 4) {
    const a = alphabet.indexOf(base64[i]);
    const b = alphabet.indexOf(base64[i + 1]);
    const c = base64[i + 2] === "=" ? 0 : alphabet.indexOf(base64[i + 2]);
    const d = base64[i + 3] === "=" ? 0 : alphabet.indexOf(base64[i + 3]);
    const n = (a << 18) | (b << 12) | (c << 6) | d;

    if (offset < size) bytes[offset++] = (n >> 16) & 255;
    if (offset < size) bytes[offset++] = (n >> 8) & 255;
    if (offset < size) bytes[offset++] = n & 255;
  }

  return bytes;
}

function getImageFormat(bytes: Uint8Array): { extension: string; mime: string } {
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { extension: "jpg", mime: "image/jpeg" };
  }

  if (bytes.length >= 8 &&
      [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => bytes[i] === n)) {
    return { extension: "png", mime: "image/png" };
  }

  if (
    bytes.length >= 12 &&
    [82, 73, 70, 70].every((n, i) => bytes[i] === n) &&
    [87, 69, 66, 80].every((n, i) => bytes[8 + i] === n)
  ) {
    return { extension: "webp", mime: "image/webp" };
  }

  throw new Error("Unsupported product image format.");
}

export async function uploadCloudProductImage(
  shopId: string,
  productId: string,
  uri: string,
): Promise<string> {
  if (!isManagedProductImage(uri)) {
    throw new Error("Select a valid product photo from your gallery.");
  }

  const fileInfo = await FileSystem.getInfoAsync(uri);

  if (!fileInfo.exists || fileInfo.isDirectory || !fileInfo.size) {
    throw new Error("The selected product image is unavailable.");
  }

  if (fileInfo.size > MAX_IMAGE_BYTES) {
    throw new Error("Product images must be 5 MB or smaller.");
  }

  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const bytes = decodeImageBase64(base64);
  const { extension, mime } = getImageFormat(bytes);
  const path = shopId + "/" + productId + "/" + Crypto.randomUUID() + "." + extension;

  const { data, error } = await supabase.storage.from(BUCKET)
    .upload(path, bytes.buffer, {
      contentType: mime,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) throw new Error(error.message);
  if (!data || data.path !== path) throw new Error("Unable to verify image upload.");

  return path;
}

export async function setCloudProductImage(
  shopId: string,
  productId: string,
  imagePath: string | null,
  expectedImagePath: string | null,
): Promise<ImageProductRow> {
  const { data, error } = await supabase.rpc("sprout_set_product_image", {
    p_shop_id: shopId,
    p_product_id: productId,
    ...(imagePath !== null ? { p_image_path: imagePath } : {}),
    ...(expectedImagePath !== null ? { p_expected_image_path: expectedImagePath } : {}),
  });

  if (error) throw new Error(error.message);

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.id !== productId || row.shop_id !== shopId ||
      row.image_path !== imagePath) {
    throw new Error("Unable to verify the product image.");
  }

  return row;
}

export async function getCloudProductImageUri(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET)
    .createSignedUrl(path, PRODUCT_IMAGE_URL_SECONDS);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Unable to load the product image.");
  }

  return data.signedUrl;
}

// Call only after the database confirms that the old image is unlinked.
export async function removeUnusedCloudProductImage(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);

  if (error) {
    console.warn("Unable to remove an unused product image.");
  }
}
