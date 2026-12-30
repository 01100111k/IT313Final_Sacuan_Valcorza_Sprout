type AccountStorageType = "business" | "settings" | "notifications";

export function getAccountStorageKey(
  userId: string,
  type: AccountStorageType,
): string {
  const cleanUserId = userId.trim();

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      cleanUserId,
    )
  ) {
    throw new Error("A valid seller account ID is required.");
  }

  return `sprout:${cleanUserId.toLowerCase()}:${type}-v1`;
}
