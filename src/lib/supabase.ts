import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

import type { Database } from "../types/database.types";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();

const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!supabaseUrl) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL. Please check your .env file.",
  );
}

if (!supabasePublishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Please check your .env file.",
  );
}

if (!supabaseUrl.startsWith("https://")) {
  throw new Error("Invalid Supabase project URL. The URL must use HTTPS.");
}

if (!supabasePublishableKey.startsWith("sb_publishable_")) {
  throw new Error(
    "Invalid Supabase publishable key. Please check your .env file.",
  );
}

export const supabase = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      storage: Platform.OS === "web" && typeof window === "undefined" ? undefined : AsyncStorage,
      autoRefreshToken: Platform.OS !== "web" || typeof window !== "undefined",
      persistSession: Platform.OS !== "web" || typeof window !== "undefined",
      detectSessionInUrl: false,
    },
  },
);

export function initializeAuthLifecycle(): () => void {
  if (Platform.OS === "web") {
    return () => {};
  }

  if (AppState.currentState === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }

  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });

  return () => {
    subscription.remove();
    supabase.auth.stopAutoRefresh();
  };
}

