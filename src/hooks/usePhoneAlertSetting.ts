import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

import { useAuth } from "@/hooks/useAuth";
import {
  hasPhoneAlertPermission,
  phoneAlertsSupported,
  requestPhoneAlertPermission,
} from "@/services/phoneAlertService";
import { usePhoneAlertStore } from "@/store/usePhoneAlertStore";
import { showPermissionAlert } from "@/utils/permissionAlert";

// The "Phone notifications" switch. It is on only when the seller chose it
// and the phone still allows it.

export function usePhoneAlertSetting() {
  const { userId } = useAuth();
  const chosen = usePhoneAlertStore((state) =>
    userId ? Boolean(state.enabledFor[userId]) : false,
  );
  const setEnabledFor = usePhoneAlertStore((state) => state.setEnabledFor);

  const [granted, setGranted] = useState(false);
  const [requesting, setRequesting] = useState(false);

  // Permission can change in the phone settings while Sprout is in the background.

  useEffect(() => {
    if (!phoneAlertsSupported) return;

    let active = true;

    const check = () => {
      hasPhoneAlertPermission()
        .then((value) => {
          if (active) setGranted(value);
        })
        .catch(() => undefined);
    };

    check();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const setEnabled = useCallback(
    async (enabled: boolean): Promise<void> => {
      if (!userId || !phoneAlertsSupported) return;

      if (!enabled) {
        setEnabledFor(userId, false);
        return;
      }

      setRequesting(true);

      try {
        await requestPhoneAlertPermission();
        setGranted(true);
        setEnabledFor(userId, true);
      } catch (error) {
        showPermissionAlert("Notifications are off", error);
      } finally {
        setRequesting(false);
      }
    },
    [userId, setEnabledFor],
  );

  return {
    supported: phoneAlertsSupported,
    enabled: chosen && granted,
    requesting,
    setEnabled,
  };
}
