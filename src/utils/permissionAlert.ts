import { Alert, Linking } from "react-native";

// The phone no longer asks, so only its Settings app can allow access.

export class PermissionBlockedError extends Error {}

export function showPermissionAlert(title: string, error: unknown) {
  const message = error instanceof Error ? error.message : "Please try again.";

  if (!(error instanceof PermissionBlockedError)) {
    Alert.alert(title, message);
    return;
  }

  Alert.alert(title, message, [
    { text: "Not now", style: "cancel" },
    {
      text: "Open Settings",
      onPress: () => {
        void Linking.openSettings().catch(() => undefined);
      },
    },
  ]);
}
