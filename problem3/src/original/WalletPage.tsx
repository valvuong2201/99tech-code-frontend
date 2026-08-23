/* eslint-disable */
// @ts-nocheck
/**
 * ===========================================================================
 * THE ORIGINAL SNIPPET, VERBATIM — kept for reference and diffing.
 * ===========================================================================
 *
 * This file is excluded from `tsconfig.json` because it does not compile and
 * would not run: `lhsPriority` and `classes` are both undefined identifiers.
 * The numbered markers map to the issue list in README.md.
 */
interface WalletBalance {
  currency: string;
  amount: number;
  // [#3] `blockchain` is read below but never declared here.
}
interface FormattedWalletBalance {
  currency: string;
  amount: number;
  formatted: string;
  // [#20] Duplicates every field of WalletBalance instead of extending it.
}

interface Props extends BoxProps {
  // [#16] Empty interface that adds nothing to BoxProps.
}
const WalletPage: React.FC<Props> = (props: Props) => {
  // [#17] `React.FC<Props>` and `(props: Props)` annotate the same thing twice.
  const { children, ...rest } = props;
  // [#18] `children` is destructured out and then never rendered — silently dropped.
  const balances = useWalletBalances();
  const prices = usePrices();
  // [#21] No loading or error state from either hook.

	const getPriority = (blockchain: any): number => {
	  // [#11] Redefined on every render.
	  // [#14] `any` defeats type checking on a closed set of known chains.
	  // [#12] A switch where a lookup map would be O(1) and easier to extend.
	  switch (blockchain) {
	    case 'Osmosis':
	      return 100
	    case 'Ethereum':
	      return 50
	    case 'Arbitrum':
	      return 30
	    case 'Zilliqa':
	      return 20
	    case 'Neo':
	      return 20
	    default:
	      return -99
	  }
	}

  const sortedBalances = useMemo(() => {
    return balances.filter((balance: WalletBalance) => {
		  const balancePriority = getPriority(balance.blockchain);
		  // [#1] BLOCKING: `lhsPriority` is undefined — ReferenceError on the
		  //      first iteration. `balancePriority` is assigned and never read.
		  if (lhsPriority > -99) {
		     // [#2] BLOCKING: inverted predicate — keeps only empty balances.
		     if (balance.amount <= 0) {
		       return true;
		     }
		  }
		  return false
		}).sort((lhs: WalletBalance, rhs: WalletBalance) => {
			// [#10] getPriority is called O(n log n) times instead of once per item.
			const leftPriority = getPriority(lhs.blockchain);
		  const rightPriority = getPriority(rhs.blockchain);
		  if (leftPriority > rightPriority) {
		    return -1;
		  } else if (rightPriority > leftPriority) {
		    return 1;
		  }
		  // [#4] No return for the equal case — falls out as `undefined`.
    });
    // [#9] `prices` is in the dependency array but unused in the body.
    // [#19] `.sort()` mutates; safe only because `.filter()` allocated a copy.
  }, [balances, prices]);

  const formattedBalances = sortedBalances.map((balance: WalletBalance) => {
    return {
      ...balance,
      // [#6] `toFixed()` with no argument rounds to 0 decimals — 1.5 renders as "2".
      formatted: balance.amount.toFixed()
    }
  })
  // [#5] BLOCKING: `formattedBalances` is computed and then never used.

  const rows = sortedBalances.map((balance: FormattedWalletBalance, index: number) => {
    // [#5] Maps the *unformatted* list, so `balance.formatted` is undefined below.
    // [#13] The `FormattedWalletBalance` annotation is a lie TypeScript permits.
    // [#7] `prices[balance.currency]` may be undefined -> usdValue is NaN.
    const usdValue = prices[balance.currency] * balance.amount;
    return (
      <WalletRow 
        className={classes.row}
        // [#22] `classes` is never defined or imported — ReferenceError.
        key={index}
        // [#8] Array index as key, on a list whose whole purpose is to reorder.
        amount={balance.amount}
        usdValue={usdValue}
        formattedAmount={balance.formatted}
      />
    )
  })
  // [#15] `rows` and `formattedBalances` are rebuilt on every render, unmemoized.

  return (
    <div {...rest}>
      {rows}
    </div>
  )
}
