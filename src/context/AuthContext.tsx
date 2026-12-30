import type { Session, User } from "@supabase/supabase-js";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "../lib/supabase";

type AuthStatus =
  | "checking"
  | "signed-out"
  | "unverified"
  | "onboarding"
  | "ready"
  | "error";

type AuthContextValue = {
  session: Session | null;

  user: User | null;

  userId: string | null;

  loading: boolean;

  error: string | null;

  status: AuthStatus;

  isAuthenticated: boolean;

  isEmailVerified: boolean;

  onboardingCompleted: boolean;

  canAccessBusiness: boolean;

  refreshAccount: () => Promise<void>;

  signOut: () => Promise<void>;
};

type AccountVerification = {
  userId: string | null;

  status: AuthStatus;

  error: string | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  const [sessionLoading, setSessionLoading] = useState(true);

  const [signingOut, setSigningOut] = useState(false);

  const [signOutError, setSignOutError] = useState<string | null>(null);

  const [verification, setVerification] = useState<AccountVerification>({
    userId: null,
    status: "checking",
    error: null,
  });

  const [attempt, setAttempt] = useState(0);

  const user = session?.user ?? null;

  const userId = user?.id ?? null;

  // Listen for authentication changes.

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) {
        return;
      }

      setSession(nextSession);

      setSessionLoading(false);

      if (event === "SIGNED_OUT" || event === "USER_UPDATED") {
        setVerification({
          userId: nextSession?.user.id ?? null,

          status: nextSession ? "checking" : "signed-out",

          error: null,
        });

        setAttempt((previous) => previous + 1);
      }
    });

    return () => {
      active = false;

      subscription.unsubscribe();
    };
  }, []);

  // Verify the seller with Supabase.

  useEffect(() => {
    if (sessionLoading || signingOut) {
      return;
    }

    let active = true;

    if (!userId) {
      setVerification({
        userId: null,

        status: "signed-out",

        error: null,
      });

      return;
    }

    setVerification({
      userId,

      status: "checking",

      error: null,
    });

    const verifyAccount = async () => {
      try {
        const {
          data: { user: verifiedUser },
          error: userError,
        } = await supabase.auth.getUser();

        if (!active) {
          return;
        }

        if (userError) {
          throw userError;
        }

        if (!verifiedUser || verifiedUser.id !== userId) {
          throw new Error("Invalid seller session.");
        }

        // Require verified email.

        if (!verifiedUser.email_confirmed_at) {
          setVerification({
            userId,

            status: "unverified",

            error: null,
          });

          return;
        }

        // Retrieve the seller's own profile.

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, onboarding_completed")
          .eq("id", userId)
          .single();

        if (!active) {
          return;
        }

        if (profileError) {
          throw profileError;
        }

        if (!profile) {
          throw new Error("Seller profile was not found.");
        }

        // Incomplete sellers cannot access
        // business screens.

        if (!profile.onboarding_completed) {
          setVerification({
            userId,

            status: "onboarding",

            error: null,
          });

          return;
        }

        // Verify that the seller owns a shop.

        const { data: shop, error: shopError } = await supabase
          .from("shops")
          .select("id")
          .eq("owner_id", userId)
          .single();

        if (!active) {
          return;
        }

        if (shopError) {
          throw shopError;
        }

        if (!shop) {
          throw new Error("Seller shop was not found.");
        }

        // Verify that business settings exist.

        const { data: settings, error: settingsError } = await supabase
          .from("business_settings")
          .select("shop_id")
          .eq("shop_id", shop.id)
          .single();

        if (!active) {
          return;
        }

        if (settingsError) {
          throw settingsError;
        }

        if (!settings) {
          throw new Error("Business settings were not found.");
        }

        // Account is eligible for business access.

        setVerification({
          userId,

          status: "ready",

          error: null,
        });
      } catch (error) {
        if (!active) {
          return;
        }

        setVerification({
          userId,

          status: "error",

          error:
            error instanceof Error
              ? error.message
              : "Unable to verify your seller account.",
        });
      }
    };

    void verifyAccount();

    return () => {
      active = false;
    };
  }, [userId, sessionLoading, signingOut, attempt]);

  // Request fresh account verification.

  const refreshAccount = useCallback(async (): Promise<void> => {
    setSignOutError(null);

    setVerification({
      userId,

      status: "checking",

      error: null,
    });

    setAttempt((previous) => previous + 1);
  }, [userId]);

  // Real Supabase sign-out.

  const signOut = useCallback(async (): Promise<void> => {
    setSignOutError(null);

    setSigningOut(true);

    setVerification({
      userId,

      status: "checking",

      error: null,
    });

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setSession(null);

      setVerification({
        userId: null,

        status: "signed-out",

        error: null,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to sign out. Please try again.";

      setSignOutError(message);

      throw new Error(message);
    } finally {
      setSigningOut(false);
    }
  }, [userId]);

  // Never reuse verification from another account.

  const status: AuthStatus =
    sessionLoading || signingOut || verification.userId !== userId
      ? "checking"
      : verification.status;

  const loading = status === "checking";

  const isAuthenticated = Boolean(session && user);

  const isEmailVerified = status === "onboarding" || status === "ready";

  const onboardingCompleted = status === "ready";

  const canAccessBusiness =
    isAuthenticated &&
    isEmailVerified &&
    onboardingCompleted &&
    !loading &&
    !signingOut;

  const error =
    signOutError ??
    (verification.userId === userId ? verification.error : null);

  return (
    <AuthContext.Provider
      value={{
        session,

        user,

        userId,

        loading,

        error,

        status,

        isAuthenticated,

        isEmailVerified,

        onboardingCompleted,

        canAccessBusiness,

        refreshAccount,

        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used within AuthProvider.");
  }

  return context;
}
