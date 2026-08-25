import type { WalletBalance } from '../vendor';

export type { WalletBalance };

/** Extends rather than duplicating WalletBalance, so the two cannot drift. */
export interface FormattedWalletBalance extends WalletBalance {
  formatted: string;
  /** Null when no price is available for the currency. */
  usdValue: number | null;
}
