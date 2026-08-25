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

export function WalletPage({ children, ...rest }: BoxProps) {
  const balances = useWalletBalances();
  const prices = usePrices();

  // Depends on `balances` alone. The original also listed `prices`, which it
  // never used, so every price tick re-sorted the list for an identical result.
  const sortedBalances = useMemo(() => {
    return balances
      .filter(
        (balance: WalletBalance) =>
          isSupportedChain(balance.blockchain) && balance.amount > 0,
      )
      // Priority computed once per balance rather than inside the comparator,
      // and `.map` gives us an array we own, so `.sort` cannot touch the hook's.
      .map((balance) => ({ balance, priority: getPriority(balance.blockchain) }))
      .sort((lhs, rhs) => {
        if (lhs.priority !== rhs.priority) return rhs.priority - lhs.priority;
        return lhs.balance.currency.localeCompare(rhs.balance.currency);
      })
      .map(({ balance }) => balance);
  }, [balances]);

  // Split from the sort because this is the step that needs `prices`: a tick
  // re-runs the cheap formatting pass without re-running the sort.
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
          key={balance.currency}
          className={classes.row}
          amount={balance.amount}
          usdValue={balance.usdValue ?? 0}
          formattedAmount={balance.formatted}
        />
      ))}
      {children}
    </div>
  );
}
