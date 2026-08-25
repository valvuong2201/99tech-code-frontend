import { useMemo } from 'react';
import type { Token } from '../types';

/**
 * Pretend wallet. There is no wallet connection in this exercise, but without
 * balances the form cannot demonstrate its most important validation rule or
 * the MAX button.
 *
 * Derived from a hash of the ticker so balances stay stable across reloads —
 * a value that changed every render would make the form impossible to reason
 * about. Sized to roughly $200-$12,000 so the numbers look plausible for both
 * WBTC and SWTH.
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

/** FNV-1a: small, stable, and spreads tickers well enough across the range. */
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
