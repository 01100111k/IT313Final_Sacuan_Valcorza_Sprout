export function toCentavos(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCentavos(amount: number): number {
  return amount / 100;
}

export function parseCashAmount(value: string): number | null {
  const cleaned = value.trim();

  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) {
    return null;
  }

  const amount = Number(cleaned);

  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(toCentavos(amount))
  ) {
    return null;
  }

  return toCentavos(amount);
}

export function getPaymentPresets(totalAmount: number): number[] {
  const denominations = [20, 50, 100, 200, 500, 1000];

  return denominations.filter((amount) => amount > totalAmount).slice(0, 3);
}
