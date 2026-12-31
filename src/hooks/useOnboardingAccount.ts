import { useCallback, useEffect, useRef, useState } from "react";

import {
  getOnboardingAccount,
  OnboardingAccountError,
  type OnboardingAccount,
} from "@/services/profileService";

// Load the seller being onboarded, with loading and error states.

export function useOnboardingAccount() {
  const [account, setAccount] = useState<OnboardingAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const busyRef = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    if (busyRef.current) return;

    busyRef.current = true;

    setLoading(true);
    setError("");
    setAccount(null);

    try {
      setAccount(await getOnboardingAccount());
    } catch (caught) {
      setError(
        caught instanceof OnboardingAccountError
          ? caught.message
          : "Unable to connect. Please check your internet connection.",
      );
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { account, loading, error, reload };
}
