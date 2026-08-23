/**
 * Stand-ins for the dependencies the original snippet referenced but did not
 * include (`BoxProps`, `useWalletBalances`, `usePrices`, `WalletRow`, `classes`).
 *
 * They exist only so the refactored component type-checks in isolation. In the
 * real application these come from the design system and the data layer; none
 * of the analysis depends on the details here.
 */
import type { ReactNode, HTMLAttributes } from 'react';

export interface BoxProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

/** The wire shape of a balance, as returned by the wallet data layer. */
export interface WalletBalance {
  currency: string;
  amount: number;
  /**
   * Present in the payload and used by the original code, but missing from the
   * original's `WalletBalance` interface — see issue #3 in the README.
   */
  blockchain: string;
}

export type PriceMap = Record<string, number | undefined>;

export declare function useWalletBalances(): WalletBalance[];
export declare function usePrices(): PriceMap;

export interface WalletRowProps {
  className?: string;
  amount: number;
  usdValue: number;
  formattedAmount: string;
}

export declare const WalletRow: React.FC<WalletRowProps>;

/** CSS-module style object; referenced as `classes.row` but never defined. */
export declare const classes: Record<string, string>;
