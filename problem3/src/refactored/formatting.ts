export const AMOUNT_DECIMALS = 4;

/** The original called `toFixed()` with no argument, i.e. 0 decimals. */
export function formatAmount(amount: number, decimals = AMOUNT_DECIMALS): string {
  return amount.toFixed(decimals);
}

/**
 * Returns null rather than NaN when a token has no price, so "no price" is a
 * state the view must handle instead of a number that poisons every total.
 */
export function computeUsdValue(amount: number, price: number | undefined): number | null {
  if (price === undefined || !Number.isFinite(price)) return null;
  return amount * price;
}
