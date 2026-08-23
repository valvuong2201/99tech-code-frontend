import { useMemo } from 'react';
import type { Token } from '../types';

/**
 * Deterministic pretend wallet.
 *
 * There is no wallet connection in this exercise, but a swap form without
 * balances cannot demonstrate its most important validation rule ("you do not
 * have that much") or a MAX button. Balances are derived from the ticker via a
 * hash so they are stable across reloads — a random balance that changes on
 * every render would make the form impossible to reason about.
 *
 * Roughly $200–$12,000 worth of each token, so the numbers look plausible for
 * both WBTC and SWTH rather than everything landing on "1.0".
 */
export function useMockBalances(tokens: readonly Token[]): Record<string, number> {
  return useMemo(() => {
    const balances: Record<string, number> = {};
    for (const token of tokens) {
      const usdWorth = 200 + (hash(token.currency) % 11_800);
      balances[token.currency] = roundTo(usdWorth / token.price, 6);
    }
    return balances;
  }, [tokens]);
}

/** FNV-1a: small, stable, and good enough to spread tickers across the range. */
function hash(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return Math.abs(h);
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
