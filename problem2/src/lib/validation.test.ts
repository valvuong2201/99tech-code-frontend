import { describe, it, expect } from 'vitest';
import {
  validateSwap,
  isAcceptableAmountKeystroke,
  MAX_INPUT_DECIMALS,
} from './validation';
import type { Token } from '../types';

const token = (currency: string, price = 1): Token => ({
  currency,
  price,
  date: '2023-08-29T07:10:40.000Z',
  iconUrl: `https://example.test/${currency}.svg`,
});

const ETH = token('ETH', 1645.93);
const USDC = token('USDC', 0.989832);

const base = { fromToken: ETH, toToken: USDC, balance: 10 };

/** Narrowing helper so the tests read cleanly. */
const reasonOf = (result: ReturnType<typeof validateSwap>) =>
  result.ok ? null : result.error.reason;

describe('validateSwap', () => {
  it('accepts a well-formed amount and returns it parsed', () => {
    const result = validateSwap({ ...base, rawAmount: '1.5' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.amount).toBe(1.5);
  });

  it('accepts an amount exactly equal to the balance', () => {
    expect(validateSwap({ ...base, rawAmount: '10' }).ok).toBe(true);
  });

  it.each([
    ['', 'EMPTY_AMOUNT'],
    ['   ', 'EMPTY_AMOUNT'],
    ['abc', 'NOT_A_NUMBER'],
    ['1,5', 'NOT_A_NUMBER'],
    ['1e5', 'NOT_A_NUMBER'],
    ['0x10', 'NOT_A_NUMBER'],
    ['-1', 'NOT_A_NUMBER'],
    ['.', 'NOT_A_NUMBER'],
    ['0', 'NOT_POSITIVE'],
    ['0.00', 'NOT_POSITIVE'],
    ['11', 'EXCEEDS_BALANCE'],
    ['10.00000001', 'EXCEEDS_BALANCE'],
  ])('rejects %o with %s', (rawAmount, expected) => {
    expect(reasonOf(validateSwap({ ...base, rawAmount }))).toBe(expected);
  });

  it('rejects more than the permitted decimal places', () => {
    const tooPrecise = `1.${'1'.repeat(MAX_INPUT_DECIMALS + 1)}`;
    expect(reasonOf(validateSwap({ ...base, rawAmount: tooPrecise }))).toBe('TOO_MANY_DECIMALS');
  });

  it('rejects a swap worth less than the minimum notional', () => {
    // 0.00000001 ETH at $1,645.93 is worth ~$0.0000165 — valid as a number,
    // pointless as a trade.
    expect(reasonOf(validateSwap({ ...base, rawAmount: '0.00000001' }))).toBe('DUST_AMOUNT');
    // The same token amount of a high-priced asset can clear the bar, which is
    // why the threshold is denominated in USD rather than in tokens.
    const expensive = token('WBTC', 26_002);
    expect(reasonOf(validateSwap({ ...base, fromToken: expensive, rawAmount: '0.000001' }))).toBe(
      null,
    );
  });

  it('reports insufficient balance before complaining about dust', () => {
    expect(reasonOf(validateSwap({ ...base, balance: 0, rawAmount: '0.00000001' }))).toBe(
      'EXCEEDS_BALANCE',
    );
  });

  it('rejects swapping a token for itself', () => {
    const result = validateSwap({ ...base, toToken: ETH, rawAmount: '1' });
    expect(reasonOf(result)).toBe('SAME_TOKEN');
  });

  it('reports a missing token before complaining about the amount', () => {
    // A half-configured form should not shout "enter an amount" first.
    expect(reasonOf(validateSwap({ ...base, toToken: null, rawAmount: '' }))).toBe(
      'NO_TOKEN_SELECTED',
    );
  });

  it('reports an empty amount before an impossible balance', () => {
    // Ordering matters: a user who has typed nothing has not made a mistake yet.
    expect(reasonOf(validateSwap({ ...base, balance: 0, rawAmount: '' }))).toBe('EMPTY_AMOUNT');
  });

  it('flags insufficient balance when the wallet is empty', () => {
    expect(reasonOf(validateSwap({ ...base, balance: 0, rawAmount: '1' }))).toBe('EXCEEDS_BALANCE');
  });
});

describe('isAcceptableAmountKeystroke', () => {
  it.each(['', '0', '0.', '.5', '123', '1.2345'])('allows the intermediate state %o', (value) => {
    expect(isAcceptableAmountKeystroke(value)).toBe(true);
  });

  it.each(['a', '1a', '1..2', '-1', '1,2', '1e5', ' 1'])('blocks %o', (value) => {
    expect(isAcceptableAmountKeystroke(value)).toBe(false);
  });

  it('blocks a keystroke that would exceed the decimal limit', () => {
    expect(isAcceptableAmountKeystroke(`1.${'1'.repeat(MAX_INPUT_DECIMALS)}`)).toBe(true);
    expect(isAcceptableAmountKeystroke(`1.${'1'.repeat(MAX_INPUT_DECIMALS + 1)}`)).toBe(false);
  });
});
