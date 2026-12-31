// Tests never reach the real server or the phone's storage.

jest.mock("@/lib/supabase", () => ({ supabase: {} }));

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
