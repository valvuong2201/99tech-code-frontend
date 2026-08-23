import { describe, it, expect } from 'vitest';
import { exchangeRate, quote, quoteBreakdown, FEE_BPS } from './swap';
import type { Token } from '../types';

const token = (currency: string, price: number): Token => ({
  currency,
  price,
  date: '2023-08-29T07:10:40.000Z',
  iconUrl: '',
});

// Real values from the feed.
const ETH = token('ETH', 1645.9337373737374);
const USDC = token('USDC', 0.989832);
const SWTH = token('SWTH', 0.004039850621239674);

describe('exchangeRate', () => {
  it('is the ratio of the two USD prices', () => {
    expect(exchangeRate(ETH, USDC)).toBeCloseTo(ETH.price / USDC.price, 9);
  });

  it('is the reciprocal in the opposite direction', () => {
    expect(exchangeRate(ETH, USDC) * exchangeRate(USDC, ETH)).toBeCloseTo(1, 12);
  });

  it('is 1 for a token against itself', () => {
    expect(exchangeRate(ETH, ETH)).toBe(1);
  });

  it('handles tokens whose prices differ by orders of magnitude', () => {
    // ETH is ~407,000x SWTH; the result must stay finite and precise.
    const rate = exchangeRate(ETH, SWTH);
    expect(Number.isFinite(rate)).toBe(true);
    expect(rate).toBeGreaterThan(100_000);
  });
});

describe('quote', () => {
  it('scales linearly with the amount', () => {
    expect(quote(ETH, USDC, 2)).toBeCloseTo(quote(ETH, USDC, 1) * 2, 9);
  });

  it('round-trips back to roughly the original amount', () => {
    const out = quote(ETH, USDC, 3);
    expect(quote(USDC, ETH, out)).toBeCloseTo(3, 9);
  });

  it('returns zero for a zero amount', () => {
    expect(quote(ETH, USDC, 0)).toBe(0);
  });
});

describe('quoteBreakdown', () => {
  const slippageBps = 50; // 0.50%

  it('deducts the fee from the gross amount', () => {
    const b = quoteBreakdown(ETH, USDC, 1, slippageBps);
    expect(b.feeAmount).toBeCloseTo((b.grossReceived * FEE_BPS) / 10_000, 12);
    expect(b.netReceived).toBeCloseTo(b.grossReceived - b.feeAmount, 12);
  });

  it('sets minimumReceived below netReceived by exactly the slippage tolerance', () => {
    const b = quoteBreakdown(ETH, USDC, 1, slippageBps);
    expect(b.minimumReceived).toBeCloseTo(b.netReceived * 0.995, 12);
    expect(b.minimumReceived).toBeLessThan(b.netReceived);
  });

  it('makes minimumReceived equal netReceived at zero slippage', () => {
    const b = quoteBreakdown(ETH, USDC, 1, 0);
    expect(b.minimumReceived).toBeCloseTo(b.netReceived, 12);
  });

  it('reports the USD value of what is being sent', () => {
    expect(quoteBreakdown(ETH, USDC, 2, slippageBps).usdValue).toBeCloseTo(ETH.price * 2, 9);
  });
});
