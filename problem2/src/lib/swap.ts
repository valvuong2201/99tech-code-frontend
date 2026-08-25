import type { Token } from '../types';

/** Both tokens are quoted in USD, so the rate is the ratio of the two prices. */
export function exchangeRate(from: Token, to: Token): number {
  return from.price / to.price;
}

export function quote(from: Token, to: Token, amount: number): number {
  return amount * exchangeRate(from, to);
}

/**
 * Invented: the brief has no fee model, but a swap form where output is exactly
 * input x rate is not a realistic one. Declared here so it is obviously a mock.
 */
export const FEE_BPS = 30; // 0.30%

export interface QuoteBreakdown {
  rate: number;
  grossReceived: number;
  feeAmount: number;
  netReceived: number;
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
