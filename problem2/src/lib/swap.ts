import type { Token } from '../types';

/**
 * Both tokens are quoted in USD, so the exchange rate is the ratio of the two
 * reference prices. `to.price` is guaranteed > 0 by `toTokenList`, so this
 * cannot divide by zero.
 */
export function exchangeRate(from: Token, to: Token): number {
  return from.price / to.price;
}

/** How much of `to` you receive for `amount` of `from`, before any fees. */
export function quote(from: Token, to: Token, amount: number): number {
  return amount * exchangeRate(from, to);
}

/**
 * Simulated protocol fee, in basis points.
 *
 * The brief has no fee model, so this is invented — but a swap form that shows
 * output === input * rate with no costs at all is not a realistic swap form,
 * and the fee gives the summary panel something honest to disclose. Declared
 * here rather than buried in a component so it is obvious it is a mock.
 */
export const FEE_BPS = 30; // 0.30%

export interface QuoteBreakdown {
  rate: number;
  grossReceived: number;
  feeAmount: number;
  netReceived: number;
  /** Minimum received after the stated slippage tolerance. */
  minimumReceived: number;
  usdValue: number;
}

export function quoteBreakdown(
  from: Token,
  to: Token,
  amount: number,
  slippageBps: number,
): QuoteBreakdown {
  const rate = exchangeRate(from, to);
  const grossReceived = amount * rate;
  const feeAmount = (grossReceived * FEE_BPS) / 10_000;
  const netReceived = grossReceived - feeAmount;
  return {
    rate,
    grossReceived,
    feeAmount,
    netReceived,
    minimumReceived: netReceived * (1 - slippageBps / 10_000),
    usdValue: amount * from.price,
  };
}
