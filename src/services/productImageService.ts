import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";

// Get the permanent product image directory.

function getImageDirectory(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error("Local image storage is unavailable.");
  }

  return `${FileSystem.documentDirectory}product-images/`;
}

// Select a photo from the phone's gallery.

export async function pickProductImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];

  if (!asset?.base64) {
    throw new Error("Unable to read the selected image.");
  }

  const directory = getImageDirectory();

  await FileSystem.makeDirectoryAsync(directory, {
    intermediates: true,
  });

  // Generate a unique image filename.

  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const fileName = `product-${uniqueId}.jpg`;

  const destinationUri = `${directory}${fileName}`;

  // Write the image directly into local storage.

  await FileSystem.writeAsStringAsync(destinationUri, asset.base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // Verify that the image was saved.

  const fileInfo = await FileSystem.getInfoAsync(destinationUri);

  if (!fileInfo.exists || fileInfo.size === 0) {
    throw new Error("Unable to save the product image.");
  }

  return destinationUri;
}

// Remove an unused product image.

export async function deleteProductImage(
  imageUri: string | null,
): Promise<void> {
  if (!imageUri) return;

  const directory = getImageDirectory();

  // Only delete images managed by Sprout.

  const fileName = imageUri.slice(directory.length);

  if (
    !imageUri.startsWith(directory) ||
    !/^product-[a-zA-Z0-9-]+\.jpg$/.test(fileName)
  ) {
    return;
  }

  try {
    await FileSystem.deleteAsync(imageUri, {
      idempotent: true,
    });
  } catch (error) {
    console.warn("Unable to remove product image:", error);
  }
}
