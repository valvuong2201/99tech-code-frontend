import type { WalletBalance } from '../vendor';

export type { WalletBalance };

/**
 * The original declared `FormattedWalletBalance` by copying every field of
 * `WalletBalance` and adding one. Extending instead means the two shapes cannot
 * drift apart when a field is added to the wire format.
 */
export interface FormattedWalletBalance extends WalletBalance {
  /** Display string, e.g. "1.5000". Never used for arithmetic. */
  formatted: string;
  /** Fiat value of the holding, or `null` when no price is available. */
  usdValue: number | null;
}
