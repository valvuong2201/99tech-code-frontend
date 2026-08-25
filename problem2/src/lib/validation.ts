import type { Token } from '../types';

export type ValidationReason =
  | 'EMPTY_AMOUNT'
  | 'NOT_A_NUMBER'
  | 'NOT_POSITIVE'
  | 'TOO_MANY_DECIMALS'
  | 'EXCEEDS_BALANCE'
  | 'SAME_TOKEN'
  | 'NO_TOKEN_SELECTED'
  | 'DUST_AMOUNT';

export interface ValidationError {
  reason: ValidationReason;
  message: string;
}

export type ValidationResult =
  | { ok: true; amount: number }
  | { ok: false; error: ValidationError };

export const MAX_INPUT_DECIMALS = 8;

/**
 * Denominated in USD, not tokens: 0.00000001 WBTC and 0.00000001 SWTH are very
 * different propositions.
 */
export const MIN_SWAP_USD = 0.01;

export interface ValidateInput {
  rawAmount: string;
  fromToken: Token | null;
  toToken: Token | null;
  balance: number;
}

/**
 * Validates the whole form in one pass, returning the parsed amount so callers
 * never re-parse the string.
 *
 * Check order runs from "hasn't finished typing" to "has made a mistake", so a
 * half-filled form never flashes "insufficient balance" at someone who has
 * typed nothing. The tests pin that ordering.
 */
export function validateSwap({
  rawAmount,
  fromToken,
  toToken,
  balance,
}: ValidateInput): ValidationResult {
  if (!fromToken || !toToken) {
    return fail('NO_TOKEN_SELECTED', 'Select a token on both sides.');
  }

  if (fromToken.currency === toToken.currency) {
    return fail('SAME_TOKEN', 'Choose a different token to receive.');
  }

  const trimmed = rawAmount.trim();
  if (trimmed === '') {
    return fail('EMPTY_AMOUNT', 'Enter an amount.');
  }

  // Stricter than Number(), which accepts "0x10", "1e5" and "  1 ".
  if (!/^\d*\.?\d*$/.test(trimmed) || trimmed === '.') {
    return fail('NOT_A_NUMBER', 'Enter a valid number.');
  }

  const decimals = trimmed.split('.')[1]?.length ?? 0;
  if (decimals > MAX_INPUT_DECIMALS) {
    return fail('TOO_MANY_DECIMALS', `Up to ${MAX_INPUT_DECIMALS} decimal places.`);
  }

  const amount = Number(trimmed);
  if (!Number.isFinite(amount)) {
    return fail('NOT_A_NUMBER', 'Enter a valid number.');
  }

  if (amount <= 0) {
    return fail('NOT_POSITIVE', 'Amount must be greater than zero.');
  }

  if (amount > balance) {
    return fail('EXCEEDS_BALANCE', `Insufficient ${fromToken.currency} balance.`);
  }

  // After the balance check so the more actionable error wins.
  if (amount * fromToken.price < MIN_SWAP_USD) {
    return fail('DUST_AMOUNT', `Minimum swap value is $${MIN_SWAP_USD.toFixed(2)}.`);
  }

  return { ok: true, amount };
}

/**
 * Whether a keystroke may enter the field. Must permit the intermediate states
 * of valid input — "", "0.", "." — which a strict number check would reject.
 */
export function isAcceptableAmountKeystroke(next: string): boolean {
  if (next === '') return true;
  if (!/^\d*\.?\d*$/.test(next)) return false;
  const decimals = next.split('.')[1]?.length ?? 0;
  return decimals <= MAX_INPUT_DECIMALS;
}

function fail(reason: ValidationReason, message: string): ValidationResult {
  return { ok: false, error: { reason, message } };
}
