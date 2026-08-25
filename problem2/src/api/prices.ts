import type { PriceRow, Token } from '../types';
import { toTokenList } from '../lib/tokens';

export const PRICES_URL = 'https://interview.switcheo.com/prices.json';

/** The one genuinely networked part of the app. */
export async function fetchTokens(signal?: AbortSignal): Promise<Token[]> {
  const response = await fetch(PRICES_URL, { signal });

  if (!response.ok) {
    throw new Error(`Price feed responded ${response.status} ${response.statusText}`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('Price feed returned an unexpected shape.');
  }

  const tokens = toTokenList(payload as PriceRow[]);
  if (tokens.length === 0) {
    throw new Error('Price feed contained no usable prices.');
  }
  return tokens;
}
