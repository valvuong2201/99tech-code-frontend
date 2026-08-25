import type { PriceRow, Token } from '../types';

const ICON_BASE = 'https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens';

/**
 * The icon repo spells these five differently from the price feed (the feed
 * upper-cases the liquid-staking prefix). raw.githubusercontent is
 * case-sensitive, so without this map they 404.
 */
const ICON_NAME_OVERRIDES: Record<string, string> = {
  RATOM: 'rATOM',
  STATOM: 'stATOM',
  STEVMOS: 'stEVMOS',
  STLUNA: 'stLUNA',
  STOSMO: 'stOSMO',
};

export function iconUrlFor(currency: string): string {
  return `${ICON_BASE}/${ICON_NAME_OVERRIDES[currency] ?? currency}.svg`;
}

/**
 * Normalises the raw feed into the token list the UI works with.
 *
 * The feed ships duplicate currencies (USDC four times, BUSD twice) with
 * differing prices, so we keep the most recent quote per currency. Tokens
 * without a usable price are dropped — a zero price would divide by zero in
 * the rate calculation.
 */
export function toTokenList(rows: readonly PriceRow[]): Token[] {
  const latestByCurrency = new Map<string, PriceRow>();

  for (const row of rows) {
    if (!row?.currency || typeof row.price !== 'number') continue;
    if (!Number.isFinite(row.price) || row.price <= 0) continue;

    const existing = latestByCurrency.get(row.currency);
    // `>=` so an exact timestamp tie resolves to the later row.
    if (!existing || Date.parse(row.date) >= Date.parse(existing.date)) {
      latestByCurrency.set(row.currency, row);
    }
  }

  return [...latestByCurrency.values()]
    .map((row) => ({
      currency: row.currency,
      price: row.price,
      date: row.date,
      iconUrl: iconUrlFor(row.currency),
    }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

export function filterTokens(tokens: readonly Token[], query: string): Token[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...tokens];
  return tokens.filter((t) => t.currency.toLowerCase().includes(q));
}
