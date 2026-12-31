import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Crypto from "expo-crypto";

import { supabase } from "@/lib/supabase";
import { takePhoto } from "@/services/cameraService";
import type { Database } from "@/types/database.types";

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

const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.7,
  base64: true,
};

export async function pickProductImage(): Promise<string | null> {
  return savePickedImage(
    await ImagePicker.launchImageLibraryAsync(PHOTO_OPTIONS),
  );
}

export async function takeProductPhoto(): Promise<string | null> {
  return savePickedImage(await takePhoto(PHOTO_OPTIONS));
}

async function savePickedImage(
  result: ImagePicker.ImagePickerResult,
): Promise<string | null> {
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

// Cloud objects use immutable, shop-scoped names. Cache only paths generated
// by Sprout, never arbitrary paths or external URLs.
const cloudImageDownloads = new Map<string, Promise<void>>();
const nextCacheAttemptAt = new Map<string, number>();

function cachedImageLocation(path: string): { folder: string; uri: string } | null {
  const root = FileSystem.cacheDirectory;
  if (!root) return null;

  const uuid = "[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}";
  const pattern = new RegExp(
    "^(" + uuid + ")/(" + uuid + ")/(" + uuid + ")[.](jpg|png|webp)$",
  );
  const match = pattern.exec(path);
  if (!match) return null;

  const folder = root + "sprout-cloud-images-v1/" + match[1] + "/" + match[2] + "/";
  return { folder, uri: folder + match[3] + "." + match[4] };
}

export async function getCachedCloudProductImageUri(
  path: string,
): Promise<string | null> {
  const location = cachedImageLocation(path);
  if (!location) return null;

  try {
    const info = await FileSystem.getInfoAsync(location.uri);
    if (!info.exists || info.isDirectory || !info.size || info.size > MAX_IMAGE_BYTES) {
      return null;
    }
    return location.uri;
  } catch {
    return null;
  }
}

// Download in the background, so slow photos never hold up inventory or
// checkout. The device cache is private, disposable, and separated by shop.
export function warmCloudProductImageCache(path: string, signedUrl: string): void {
  const location = cachedImageLocation(path);
  if (!location || cloudImageDownloads.has(path) ||
      (nextCacheAttemptAt.get(path) ?? 0) > Date.now()) return;

  // Avoid repeated downloads when the network or device cache is unavailable.
  nextCacheAttemptAt.set(path, Date.now() + 60_000);
  const operation = (async () => {
    if (await getCachedCloudProductImageUri(path)) return;

    const temporary = location.folder + "download-" + Crypto.randomUUID() + ".tmp";

    try {
      await FileSystem.makeDirectoryAsync(location.folder, { intermediates: true });

      const result = await FileSystem.downloadAsync(signedUrl, temporary);
      if (result.status < 200 || result.status >= 300) return;

      const info = await FileSystem.getInfoAsync(temporary);
      if (!info.exists || info.isDirectory || !info.size || info.size > MAX_IMAGE_BYTES) {
        return;
      }

      // Validate that the download is an actual supported image before placing
      // it at the final cache path. A failed download must never poison the cache.
      const header = await FileSystem.readAsStringAsync(temporary, {
        encoding: FileSystem.EncodingType.Base64,
        position: 0,
        length: Math.min(info.size, 16),
      });
      getImageFormat(decodeImageBase64(header));

      await FileSystem.moveAsync({ from: temporary, to: location.uri });
      nextCacheAttemptAt.delete(path);
    } catch {
      // Continue displaying the authorized remote URI if caching is unavailable.
    } finally {
      await FileSystem.deleteAsync(temporary, { idempotent: true }).catch(() => undefined);
    }
  })().catch(() => undefined);

  cloudImageDownloads.set(path, operation);
  void operation.finally(() => {
    if (cloudImageDownloads.get(path) === operation) cloudImageDownloads.delete(path);
  });
}

// Retry transient signing failures. Never make the bucket public or save a
// signed URL in AsyncStorage.
export async function getCloudProductImageUri(path: string): Promise<string> {
  let lastError: unknown;

  for (const delay of [0, 350, 1000]) {
    if (delay) await new Promise<void>((resolve) => setTimeout(resolve, delay));

    try {
      const { data, error } = await supabase.storage.from(BUCKET)
        .createSignedUrl(path, PRODUCT_IMAGE_URL_SECONDS);

      if (error || !data?.signedUrl) {
        throw new Error(error?.message ?? "Unable to load the product image.");
      }

      return data.signedUrl;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to load the product image.");
}

// Call only after the database confirms that the old image is unlinked.
export async function removeUnusedCloudProductImage(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);

  if (error) {
    console.warn("Unable to remove an unused product image.");
  }

  const location = cachedImageLocation(path);
  nextCacheAttemptAt.delete(path);
  if (location) {
    // Do not delay a completed product update while a former photo downloads.
    void Promise.resolve(cloudImageDownloads.get(path))
      .then(() => FileSystem.deleteAsync(location.uri, { idempotent: true }))
      .catch(() => undefined);
  }
}
