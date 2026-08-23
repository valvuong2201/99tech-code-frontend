# Problem 3 — Messy React

Analysis of the provided `WalletPage` component, plus a refactor.

| | |
|---|---|
| **The analysis** | this file — 22 issues, grouped by severity |
| **Original, annotated** | [`src/original/WalletPage.tsx`](src/original/WalletPage.tsx) — verbatim, with `[#n]` markers |
| **Refactor** | [`src/refactored/`](src/refactored/) — `WalletPage.tsx`, `blockchain.ts`, `formatting.ts`, `types.ts` |

```bash
npm install
npm run typecheck   # the refactor compiles under strict TS; the original does not
```

`src/vendor/` holds stubs for the things the snippet referenced but never
defined (`BoxProps`, `useWalletBalances`, `usePrices`, `WalletRow`, `classes`)
so the refactor can be type-checked in isolation. `src/original/` is excluded
from `tsconfig.json` — it cannot compile, which is itself finding #1.

## Summary

The headline is that **this component cannot run at all**. `lhsPriority` is
never declared, so the first `.filter()` callback throws a `ReferenceError`;
`classes` is never defined either. Underneath the crash sit two more logic bugs
that would each produce a visibly wrong wallet, and a set of inefficiencies
that would make it slow once it did work.

| Severity | Count | Effect |
|---|---|---|
| Blocking | 5 | Crashes, or renders demonstrably wrong data |
| Type safety | 5 | Bugs the compiler should have caught but was told not to |
| Performance | 5 | Wasted renders and avoidable recomputation |
| React correctness | 3 | Incorrect reconciliation, dropped props |
| Clarity | 4 | Dead code, redundancy, latent hazards |

---

## Blocking bugs

### 1. `lhsPriority` is not defined — the component throws

```ts
const balancePriority = getPriority(balance.blockchain);  // assigned...
if (lhsPriority > -99) {                                  // ...never read
```

`balancePriority` is computed and discarded; `lhsPriority` does not exist in
any enclosing scope. This is a `ReferenceError` on the first iteration of the
filter, on first render. The name suggests it was copy-pasted from the
comparator below, where `lhs`/`rhs` are the parameter names.

**Fix:** read the variable that was actually assigned.

### 2. The filter predicate is inverted — only empty balances are shown

```ts
if (balance.amount <= 0) {
  return true;   // keeps balances of zero or less
}
```

The condition keeps exactly the balances a user does *not* hold. A wallet page
showing only your empty positions is the opposite of the requirement. Combined
with #1, the intent was clearly "supported chain **and** a positive amount".

**Fix:** `isSupportedChain(balance.blockchain) && balance.amount > 0`.

### 3. `WalletBalance` is missing the `blockchain` field

```ts
interface WalletBalance {
  currency: string;
  amount: number;
}                                    // no `blockchain`
...
getPriority(balance.blockchain)      // but it is read here
```

The property the entire sort depends on is absent from the interface. This is
only survivable because `getPriority` takes `any` (#12) — the two defects prop
each other up, which is how the missing field escaped notice.

**Fix:** declare `blockchain` on the interface; type it as a union where possible.

### 4. `formattedBalances` is computed, then thrown away

```ts
const formattedBalances = sortedBalances.map(...)   // built here
const rows = sortedBalances.map(...)                // ...and not used here
  formattedAmount={balance.formatted}               // -> undefined
```

`rows` maps over `sortedBalances`, not `formattedBalances`, so `balance.formatted`
is `undefined` on every row and `WalletRow` receives `formattedAmount={undefined}`.
The formatting work is done and then discarded — one wasted O(n) pass *and* a
blank column in the UI.

**Fix:** render the formatted list.

### 5. `classes` is never defined

`className={classes.row}` references an identifier with no declaration or
import anywhere in the snippet — a second `ReferenceError`.

**Fix:** import the CSS module (stubbed in `src/vendor/`).

---

## Type-safety issues

### 6. `blockchain: any` disables checking on a closed set

`any` is what let #3 through: with a proper union type, `balance.blockchain`
would have been a compile error, and a typo like `'Etherium'` would be caught
rather than silently scoring `-99`.

**Fix:** derive a union from the priority table (`keyof typeof CHAIN_PRIORITY`),
and narrow once at the network boundary.

### 7. The `FormattedWalletBalance` annotation in `.map` is a lie

```ts
sortedBalances.map((balance: FormattedWalletBalance, index: number) => ...)
```

`sortedBalances` is `WalletBalance[]`. Annotating the callback parameter as
`FormattedWalletBalance` asserts a `formatted` field that does not exist on
those objects. TypeScript permits it because method parameters are compared
**bivariantly** — a deliberate unsoundness in the language, and not something
`strict` mode closes. So the compiler stays silent while the annotation
actively conceals bug #4.

**Fix:** let the element type be inferred and never re-annotate a `.map`
parameter to something wider than the array holds.

### 8. `prices[balance.currency]` is assumed to exist

```ts
const usdValue = prices[balance.currency] * balance.amount;
```

`prices` is an index signature, so a missing token yields `undefined`, and
`undefined * amount` is `NaN` — rendered straight into the DOM, and poisoning
any total computed downstream. (The sibling problem in this challenge states
outright that not every token has a price, so this is a real case.)

**Fix:** `noUncheckedIndexedAccess`, and model "no price" as `number | null`
so the view has to handle it.

### 9. The sort comparator has no return for equal elements

```ts
if (leftPriority > rightPriority) return -1;
else if (rightPriority > leftPriority) return 1;
// no final return
```

Worth stating precisely, because it is often described as a crash and it is
not: the callback returns `undefined`, `SortCompare` applies `ToNumber` to get
`NaN`, and the spec says treat `NaN` as `+0`. So it behaves as "equal" by
accident. The problem is that it is accidental — `noImplicitReturns` flags it,
and Neo and Zilliqa genuinely tie at priority 20, so the path is live.

**Fix:** return a number on every path; add an explicit tiebreak.

### 10. `interface Props extends BoxProps {}` adds nothing

An empty interface is the same type as what it extends (`no-empty-interface`).

**Fix:** use `BoxProps` directly.

---

## Computational inefficiencies

### 11. `useMemo` depends on `prices`, which it never uses

```ts
}, [balances, prices]);   // the body reads only `balances`
```

`prices` changes on every market tick. Each tick invalidates the memo and
re-runs the whole filter-and-sort to produce a byte-identical result. In a
wallet this is the single most expensive mistake in the file — it converts an
O(n log n) sort from once-per-balance-change into once-per-price-tick.

**Fix:** depend on `[balances]`, and split the price-dependent formatting into
its own memo so a tick re-runs only the cheap O(n) pass.

### 12. `getPriority` is called O(n log n) times instead of O(n)

The comparator calls `getPriority` on both operands at every comparison, so a
list of *n* balances performs ~2n·log₂(n) lookups instead of *n*.

**Fix:** decorate-sort-undecorate — compute priority once per balance, sort the
decorated array, then unwrap.

### 13. `getPriority` is reallocated on every render

It closes over nothing — it is a pure function of its argument — yet it is
redefined inside the component body on every render.

**Fix:** hoist it to module scope. Free, testable, and reusable.

### 14. A `switch` where a lookup belongs

Five string comparisons walked linearly, when a `Record` is a single hash
lookup and makes adding a chain a one-line data change instead of a new
control-flow branch.

### 15. `formattedBalances` and `rows` are rebuilt on every render

Both are plain expressions in the component body, so every render — including
ones triggered by an unrelated parent — re-runs the map and allocates a fresh
array of elements.

**Fix:** `useMemo`. Honest caveat: memoising the array only prevents downstream
re-renders if `WalletRow` is itself wrapped in `React.memo`. Without that, the
saving is the allocation, not the render. Both are worth doing; neither is
worth doing without knowing that.

---

## React correctness

### 16. `key={index}` on a list whose purpose is to reorder

Index keys tell React that the item at position 0 is "the same item" across
renders. This list is explicitly sorted by priority, so after a re-sort React
reuses the DOM node and component state of one token for a different token —
producing wrong-looking rows, and losing local state or aborting animations in
`WalletRow`.

**Fix:** `key={balance.currency}` — stable and unique per row.

### 17. `children` is destructured and silently dropped

```ts
const { children, ...rest } = props;   // children pulled out
return <div {...rest}>{rows}</div>;    // and never rendered
```

The props type advertises `children`, so a caller can pass them and watch them
vanish. Either render them or leave them in `...rest`.

### 18. No loading or error state

`useWalletBalances()` and `usePrices()` are network-backed but treated as if
they resolve synchronously and always succeed. At minimum the empty state
("no balances" vs "still loading") is currently indistinguishable.

---

## Clarity and latent hazards

### 19. `.sort()` mutates, and only luck keeps that safe here

`.sort()` sorts in place. It is safe *in this instance* because `.filter()`
allocated a fresh array first — but that makes correctness a property of the
chain's shape, not of the code. Deleting or reordering the filter silently
begins mutating the array owned by `useWalletBalances`, corrupting shared state
and producing a bug with no obvious cause.

**Fix:** sort an array you own (`.toSorted()`, or sort the decorated copy).

### 20. `FormattedWalletBalance` duplicates instead of extends

It restates every field of `WalletBalance` and adds one. The two shapes will
drift the first time a field is added to the wire format.

**Fix:** `interface FormattedWalletBalance extends WalletBalance { ... }`.

### 21. `.toFixed()` with no argument

Defaults to **0 decimal places**: 1.5 renders as `"2"`, and 0.4 renders as
`"0"`. For token balances that is a serious display bug.

**Fix:** an explicit decimal count.

### 22. `React.FC<Props>` and `(props: Props)` annotate the same thing twice

Redundant. (`React.FC` also carries an implicit `children` in React 17 and
earlier, which interacts confusingly with #17.)

---

## What the refactor changes

- Two memos with **different dependency sets**: the expensive sort keyed on
  `balances`, the cheap formatting keyed on `[sortedBalances, prices]`. A price
  tick no longer re-sorts.
- Priority lookup moved to module scope as a `Record`, typed via
  `keyof typeof`, computed once per balance.
- `usdValue` modelled as `number | null` so a missing price is a state the view
  handles, not a `NaN` that leaks.
- Stable `key`, restored filter intent, formatted list actually rendered,
  `children` rendered, explicit decimals, explicit sort tiebreak.

## What I would do next, given more than the snippet

- Wrap `WalletRow` in `React.memo` — without it, memoising the row array saves
  the allocation but not the re-render (#15).
- Move `usdValue` formatting into `Intl.NumberFormat` with a memoised
  formatter; `toFixed` is the wrong tool for user-facing currency.
- Virtualise the list if a wallet can hold hundreds of balances.
- Validate the hook payloads at the boundary (zod or equivalent) so
  `blockchain` narrows to the union once and #3 becomes structurally impossible.
- Add loading/error/empty states (#18).
