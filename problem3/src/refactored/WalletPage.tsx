import { useMemo } from 'react';
import {
  useWalletBalances,
  usePrices,
  WalletRow,
  classes,
  type BoxProps,
  type PriceMap,
  type WalletBalance,
} from '../vendor';
import { getPriority, isSupportedChain } from './blockchain';
import { formatAmount, computeUsdValue } from './formatting';
import type { FormattedWalletBalance } from './types';

/**
 * Refactored WalletPage. See README.md for the full issue list; the comments
 * below only mark the decisions that are not self-evident from the code.
 *
 * `Props` is gone — an empty interface extending `BoxProps` added nothing, so
 * the component takes `BoxProps` directly.
 */
export function WalletPage({ children, ...rest }: BoxProps) {
  const balances = useWalletBalances();
  const prices = usePrices();

  /**
   * Filter and sort. Depends on `balances` alone — the original also listed
   * `prices`, which appears nowhere in this computation, so every price tick
   * (frequent, in a wallet) threw away the memo and re-sorted the whole list
   * for an identical result.
   *
   * Priority is computed once per balance and carried through the sort
   * (decorate-sort-undecorate) rather than recomputed inside the comparator,
   * which the original called O(n log n) times instead of O(n).
   */
  const sortedBalances = useMemo(() => {
    return balances
      .filter(
        (balance: WalletBalance) =>
          // Restored intent: show chains we support that hold a positive
          // balance. The original kept `amount <= 0`, i.e. only empty wallets.
          isSupportedChain(balance.blockchain) && balance.amount > 0,
      )
      .map((balance) => ({ balance, priority: getPriority(balance.blockchain) }))
      // Sorting the decorated array, which `.map` freshly allocated, so the
      // in-place `.sort` can never reach the array owned by the hook.
      .sort((lhs, rhs) => {
        // Descending priority, then a stable tiebreak. The original returned
        // `undefined` for equal priorities; ToNumber(undefined) is NaN, which
        // the spec treats as 0, so it happened to work — but it relied on
        // coercion rather than saying so, and Neo/Zilliqa both sit at 20.
        if (lhs.priority !== rhs.priority) return rhs.priority - lhs.priority;
        return lhs.balance.currency.localeCompare(rhs.balance.currency);
      })
      .map(({ balance }) => balance);
  }, [balances]);

  /**
   * Format and price. Split from the sort because it has a different
   * dependency set: this is the step that genuinely needs `prices`, so a price
   * tick re-runs the cheap formatting pass without re-running the sort.
   *
   * The original computed a `formattedBalances` array and then never used it,
   * mapping over the unformatted list instead — which is why `formattedAmount`
   * reached `WalletRow` as `undefined`.
   */
  const formattedBalances = useMemo<FormattedWalletBalance[]>(() => {
    return sortedBalances.map((balance) => ({
      ...balance,
      formatted: formatAmount(balance.amount),
      usdValue: computeUsdValue(balance.amount, (prices as PriceMap)[balance.currency]),
    }));
  }, [sortedBalances, prices]);

  return (
    <div {...rest}>
      {formattedBalances.map((balance) => (
        <WalletRow
          // `currency` is stable and unique per row. The original used the
          // array index on a list whose entire purpose is to reorder, so React
          // reconciled row 0 against a different token after every re-sort.
          key={balance.currency}
          className={classes.row}
          amount={balance.amount}
          usdValue={balance.usdValue ?? 0}
          formattedAmount={balance.formatted}
        />
      ))}
      {/* The original destructured `children` out of props and dropped it. */}
      {children}
    </div>
  );
}
