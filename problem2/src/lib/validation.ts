import type { Token } from '../types';

/**
 * Every way the form can be invalid, as a closed union rather than loose
 * strings. Keeping the reason separate from the message means the UI decides
 * how to present it (inline, disabled button, tooltip) and tests assert on the
 * reason rather than on copy.
 */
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

/** Maximum decimals accepted in the amount field. */
export const MAX_INPUT_DECIMALS = 8;

/**
 * Minimum notional value of a swap, in USD.
 *
 * An earlier version expressed this as a minimum *token* amount (1e-8), which
 * turned out to be unreachable: the 8-decimal input cap rejects anything
 * smaller first, so the branch was dead. Expressed in USD it is both reachable
 * and more meaningful — 0.00000001 WBTC and 0.00000001 SWTH are wildly
 * different propositions, and it is the value that decides whether a swap is
 * worth making.
 */
export const MIN_SWAP_USD = 0.01;

export interface ValidateInput {
  rawAmount: string;
  fromToken: Token | null;
  toToken: Token | null;
  balance: number;
}

/**
 * Validates the whole form in one pass and returns the parsed amount on
 * success, so callers never re-parse the string.
 *
 * Order matters: the checks run from "the user has not finished typing" to
 * "the user has made a mistake", so a half-typed field never flashes a
 * scary error like "insufficient balance".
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
    return fail('SAME_TOKEN', `Choose a different token to receive.`);
  }

  const trimmed = rawAmount.trim();
  if (trimmed === '') {
    return fail('EMPTY_AMOUNT', 'Enter an amount.');
  }

  // Deliberately stricter than `Number()`, which accepts "0x10", "1e5", "  1 "
  // and even "" — none of which a user means to type into an amount field.
  if (!/^\d*\.?\d*$/.test(trimmed) || trimmed === '.') {
    return fail('NOT_A_NUMBER', 'Enter a valid number.');
  }

  const decimals = trimmed.split('.')[1]?.length ?? 0;
  if (decimals > MAX_INPUT_DECIMALS) {
    return fail(
      'TOO_MANY_DECIMALS',
      `Up to ${MAX_INPUT_DECIMALS} decimal places.`,
    );
  }

  const amount = Number(trimmed);
  if (!Number.isFinite(amount)) {
    return fail('NOT_A_NUMBER', 'Enter a valid number.');
  }

  if (amount <= 0) {
    return fail('NOT_POSITIVE', 'Amount must be greater than zero.');
  }

  if (amount > balance) {
    return fail(
      'EXCEEDS_BALANCE',
      `Insufficient ${fromToken.currency} balance.`,
    );
  }

  // Checked after the balance so the more actionable error wins: a user who
  // typed more than they hold should hear about that first.
  if (amount * fromToken.price < MIN_SWAP_USD) {
    return fail('DUST_AMOUNT', `Minimum swap value is $${MIN_SWAP_USD.toFixed(2)}.`);
  }

  return { ok: true, amount };
}

/**
 * Whether an in-progress keystroke should be allowed into the field at all.
 *
 * Rejecting bad characters on keypress is friendlier than accepting them and
 * then showing an error, but it must still permit the *intermediate* states of
 * valid input — "", "0.", "." — which a strict number check would reject.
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
