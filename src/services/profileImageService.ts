import * as ImagePicker from "expo-image-picker";

import * as FileSystem from "expo-file-system/legacy";

import { takePhoto } from "@/services/cameraService";

// Profile image storage configuration.

const PROFILE_IMAGE_FOLDER = "profile-images";

// Get the permanent profile image directory.

function getProfileImageDirectory(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error("Profile image storage is unavailable.");
  }

  return FileSystem.documentDirectory + PROFILE_IMAGE_FOLDER + "/";
}

// Create the profile image directory
// if it does not exist.

async function ensureProfileImageDirectory(): Promise<string> {
  const directory = getProfileImageDirectory();

  const info = await FileSystem.getInfoAsync(directory);

  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(directory, {
      intermediates: true,
    });
  } else if (!info.isDirectory) {
    throw new Error("The profile image directory is invalid.");
  }

  return directory;
}

// Determine the image file extension.

function getImageExtension(asset: ImagePicker.ImagePickerAsset): string {
  const mimeType = asset.mimeType?.toLowerCase();

  switch (mimeType) {
    case "image/jpeg":
    case "image/jpg":
      return "jpg";

    case "image/png":
      return "png";

    case "image/webp":
      return "webp";

    case "image/heic":
      return "heic";

    case "image/heif":
      return "heif";
  }

  const source = asset.fileName || asset.uri;

  const extension = source.split("?")[0].split(".").pop()?.toLowerCase();

  if (
    extension &&
    ["jpg", "jpeg", "png", "webp", "heic", "heif"].includes(extension)
  ) {
    return extension === "jpeg" ? "jpg" : extension;
  }

  throw new Error("This image format is not supported.");
}

// Generate a unique profile image filename.

function createProfileImageName(extension: string): string {
  const timestamp = Date.now();

  const randomId = Math.random().toString(36).slice(2, 10);

  return `profile-${timestamp}-${randomId}.${extension}`;
}

// Check whether an image belongs to
// Sprout's managed profile image directory.

export function isManagedProfileImage(uri: string | null | undefined): boolean {
  if (!uri || !FileSystem.documentDirectory) {
    return false;
  }

  const directory = getProfileImageDirectory();

  if (!uri.startsWith(directory)) {
    return false;
  }

  const fileName = uri.slice(directory.length);

  return /^profile-\d+-[a-z0-9]+\.(jpg|png|webp|heic|heif)$/.test(fileName);
}

// Save a selected profile image
// into permanent application storage.

export async function saveProfileImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<string> {
  if (!asset.uri) {
    throw new Error("No valid image was selected.");
  }

  const extension = getImageExtension(asset);

  const directory = await ensureProfileImageDirectory();

  const fileName = createProfileImageName(extension);

  const destination = directory + fileName;

  try {
    // Copy the selected image.

    await FileSystem.copyAsync({
      from: asset.uri,

      to: destination,
    });

    // Verify that the saved file exists.

    const fileInfo = await FileSystem.getInfoAsync(destination);

    if (!fileInfo.exists || fileInfo.isDirectory || fileInfo.size === 0) {
      throw new Error("The selected profile image could not be saved.");
    }

    return destination;
  } catch (error) {
    // Remove any incomplete image file.

    await FileSystem.deleteAsync(destination, {
      idempotent: true,
    }).catch(() => undefined);

    throw error;
  }
}

const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],

  allowsEditing: true,

  aspect: [1, 1],

  quality: 0.8,
};

// Open the device image gallery. The phone's photo picker needs no permission.

export async function pickProfileImage(): Promise<string | null> {
  return savePickedImage(
    await ImagePicker.launchImageLibraryAsync(PHOTO_OPTIONS),
  );
}

// Take a new profile photo with the camera.

export async function takeProfilePhoto(): Promise<string | null> {
  return savePickedImage(await takePhoto(PHOTO_OPTIONS));
}

async function savePickedImage(
  result: ImagePicker.ImagePickerResult,
): Promise<string | null> {
  // Return null if the user cancels.

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];

  if (!asset) {
    throw new Error("No profile photo was selected.");
  }

  // Save the image permanently.

  return saveProfileImage(asset);
}

// Check whether a profile image exists.

export async function profileImageExists(
  uri: string | null | undefined,
): Promise<boolean> {
  if (!uri) {
    return false;
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);

    return info.exists && !info.isDirectory && info.size !== 0;
  } catch {
    return false;
  }
}

// Delete a managed profile image.

export async function deleteProfileImage(
  uri: string | null | undefined,
): Promise<void> {
  if (!uri || !isManagedProfileImage(uri)) {
    return;
  }

  await FileSystem.deleteAsync(uri, {
    idempotent: true,
  });
}

// Remove an unsaved profile image
// without deleting the currently saved photo.

export async function discardProfileImage(
  draftUri: string | null,

  savedUri: string | null,
): Promise<void> {
  if (!draftUri || draftUri === savedUri) {
    return;
  }

  await deleteProfileImage(draftUri);
}

// Remove the previous profile photo
// after the new profile is successfully saved.

export async function cleanupPreviousProfileImage(
  previousUri: string | null,

  currentUri: string | null,
): Promise<void> {
  if (!previousUri || previousUri === currentUri) {
    return;
  }

  await deleteProfileImage(previousUri);
}
