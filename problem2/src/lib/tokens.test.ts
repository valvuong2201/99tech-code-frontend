import { describe, it, expect } from 'vitest';
import { toTokenList, filterTokens, iconUrlFor } from './tokens';
import type { PriceRow } from '../types';

const row = (currency: string, date: string, price: number): PriceRow => ({ currency, date, price });

describe('toTokenList', () => {
  it('keeps the most recent quote when a currency is duplicated', () => {
    // The real feed ships USDC four times with prices from 0.9898 to 1.0000.
    const tokens = toTokenList([
      row('USDC', '2023-08-29T07:10:30.000Z', 1),
      row('USDC', '2023-08-29T07:10:40.000Z', 0.989832),
    ]);
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.price).toBe(0.989832);
  });

  it('breaks an exact timestamp tie in favour of the later row', () => {
    const tokens = toTokenList([
      row('BUSD', '2023-08-29T07:10:40.000Z', 0.999183113),
      row('BUSD', '2023-08-29T07:10:40.000Z', 0.9998782611186441),
    ]);
    expect(tokens[0]!.price).toBe(0.9998782611186441);
  });

  it('omits tokens without a usable price', () => {
    const currencies = toTokenList([
      row('OK', '2023-01-01T00:00:00.000Z', 1.5),
      row('ZERO', '2023-01-01T00:00:00.000Z', 0),
      row('NEGATIVE', '2023-01-01T00:00:00.000Z', -1),
      row('NAN', '2023-01-01T00:00:00.000Z', Number.NaN),
      row('INFINITE', '2023-01-01T00:00:00.000Z', Number.POSITIVE_INFINITY),
    ]).map((t) => t.currency);
    expect(currencies).toEqual(['OK']);
  });

  it('survives malformed rows without throwing', () => {
    const rows = [
      null,
      undefined,
      {},
      { currency: 'NOPRICE' },
      { currency: 'STRPRICE', date: '2023-01-01T00:00:00.000Z', price: '5' },
      row('GOOD', '2023-01-01T00:00:00.000Z', 2),
    ] as unknown as PriceRow[];
    expect(toTokenList(rows).map((t) => t.currency)).toEqual(['GOOD']);
  });

  it('returns tokens sorted alphabetically', () => {
    const tokens = toTokenList([
      row('ZIL', '2023-01-01T00:00:00.000Z', 1),
      row('ATOM', '2023-01-01T00:00:00.000Z', 1),
      row('ETH', '2023-01-01T00:00:00.000Z', 1),
    ]);
    expect(tokens.map((t) => t.currency)).toEqual(['ATOM', 'ETH', 'ZIL']);
  });
});

describe('iconUrlFor', () => {
  it('uses the ticker directly when the icon repo agrees', () => {
    expect(iconUrlFor('ETH')).toBe(
      'https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens/ETH.svg',
    );
  });

  it('corrects the five tickers the icon repo spells differently', () => {
    // The feed upper-cases the liquid-staking prefix; the icon repo does not.
    // Without the override these 404.
    expect(iconUrlFor('STATOM')).toContain('/stATOM.svg');
    expect(iconUrlFor('STOSMO')).toContain('/stOSMO.svg');
    expect(iconUrlFor('STLUNA')).toContain('/stLUNA.svg');
    expect(iconUrlFor('STEVMOS')).toContain('/stEVMOS.svg');
    expect(iconUrlFor('RATOM')).toContain('/rATOM.svg');
  });
});

describe('filterTokens', () => {
  const tokens = toTokenList([
    row('ETH', '2023-01-01T00:00:00.000Z', 1),
    row('WBTC', '2023-01-01T00:00:00.000Z', 1),
    row('stETH', '2023-01-01T00:00:00.000Z', 1),
  ]);

  it('returns everything for an empty query', () => {
    expect(filterTokens(tokens, '   ')).toHaveLength(3);
  });

  it('matches case-insensitively on a substring', () => {
    expect(filterTokens(tokens, 'eth').map((t) => t.currency)).toEqual(['ETH', 'stETH']);
  });

  it('returns nothing for a non-match', () => {
    expect(filterTokens(tokens, 'doge')).toEqual([]);
  });
});
