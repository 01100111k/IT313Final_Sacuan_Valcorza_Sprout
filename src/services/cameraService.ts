import * as ImagePicker from "expo-image-picker";

import { PermissionBlockedError } from "@/utils/permissionAlert";

// Take a photo with the camera. Permission is asked only when this is called.

export async function takePhoto(
  options: ImagePicker.ImagePickerOptions,
): Promise<ImagePicker.ImagePickerResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    if (permission.canAskAgain) {
      throw new Error(
        "Allow camera access to take a photo, or choose one from your gallery.",
      );
    }

    throw new PermissionBlockedError(
      "Camera access is blocked for Sprout. Allow it in your phone settings, or choose a photo from your gallery.",
    );
  }

  return ImagePicker.launchCameraAsync(options);
}
