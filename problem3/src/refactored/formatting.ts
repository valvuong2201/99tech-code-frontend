/** Decimal places shown for a token amount. */
export const AMOUNT_DECIMALS = 4;

/**
 * The original called `balance.amount.toFixed()` with no argument, which
 * defaults to 0 decimal places: a balance of 1.5 rendered as "2", and anything
 * under 0.5 rendered as "0". For a wallet that is a serious display bug, not a
 * cosmetic one.
 */
export function formatAmount(amount: number, decimals = AMOUNT_DECIMALS): string {
  return amount.toFixed(decimals);
}

/**
 * `prices[currency]` is legitimately absent for some tokens, and
 * `undefined * amount` is `NaN`, which the original rendered straight into the
 * DOM. Returning `null` makes "no price" an explicit state the view must
 * handle rather than a number that silently poisons every total.
 */
export function computeUsdValue(amount: number, price: number | undefined): number | null {
  if (price === undefined || !Number.isFinite(price)) return null;
  return amount * price;
}
