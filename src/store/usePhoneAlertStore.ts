import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type PhoneAlertState = {
  enabledFor: Record<string, boolean>;
  setEnabledFor: (userId: string, enabled: boolean) => void;
};

// Which sellers turned on phone notifications on this device.

export const usePhoneAlertStore = create<PhoneAlertState>()(
  persist(
    (set) => ({
      enabledFor: {},
      setEnabledFor: (userId, enabled) =>
        set((state) => ({
          enabledFor: { ...state.enabledFor, [userId]: enabled },
        })),
    }),
    {
      name: "sprout:phone-alerts:v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ enabledFor: state.enabledFor }),
    },
  ),
);
