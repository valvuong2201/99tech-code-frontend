import type { PriceRow, Token } from '../types';

const ICON_BASE = 'https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens';

/**
 * The icon repository is case-sensitive, and five tickers are spelled
 * differently there than in the price feed (the feed upper-cases the liquid
 * staking prefix, the repo does not). Without this map those five tokens 404.
 *
 * Verified against the full listing of both sources: with these overrides all
 * 32 priced currencies resolve to a real icon.
 */
const ICON_NAME_OVERRIDES: Record<string, string> = {
  RATOM: 'rATOM',
  STATOM: 'stATOM',
  STEVMOS: 'stEVMOS',
  STLUNA: 'stLUNA',
  STOSMO: 'stOSMO',
};

export function iconUrlFor(currency: string): string {
  const name = ICON_NAME_OVERRIDES[currency] ?? currency;
  return `${ICON_BASE}/${name}.svg`;
}

/**
 * Turn the raw feed into the token list the UI works with.
 *
 * The feed is not clean, and both defects are load-bearing:
 *
 * 1. **Duplicate currencies.** USDC appears four times and BUSD twice, with
 *    different prices (USDC ranges 0.9898 -> 1.0000). Rendering the feed
 *    as-is would put the same token in the list four times and leave the
 *    displayed rate depending on array order. We keep the most recent quote
 *    per currency, breaking exact-timestamp ties in favour of the later row,
 *    which is the conventional "last write wins" reading of an append-style
 *    feed.
 *
 * 2. **Unusable prices.** The brief says tokens without a price may be
 *    omitted. We treat anything non-finite or <= 0 as unusable, because a
 *    zero price would produce a division by zero in the rate calculation and
 *    a negative one is meaningless.
 */
export function toTokenList(rows: readonly PriceRow[]): Token[] {
  const latestByCurrency = new Map<string, PriceRow>();

  for (const row of rows) {
    if (!row?.currency || typeof row.price !== 'number') continue;
    if (!Number.isFinite(row.price) || row.price <= 0) continue;

    const existing = latestByCurrency.get(row.currency);
    // `>=` rather than `>`: on an exact timestamp tie the later row wins.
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

/** Case-insensitive ticker search, used by the token picker. */
export function filterTokens(tokens: readonly Token[], query: string): Token[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...tokens];
  return tokens.filter((t) => t.currency.toLowerCase().includes(q));
}
