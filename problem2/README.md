# Problem 2 — Fancy Form

A currency swap form built with **Vite** + React + TypeScript. Live prices from
the Switcheo reference feed, real token icons, full input validation, and a
simulated settlement backend.

## Running

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm test           # 56 unit tests over the pure logic
npm run build      # type-check + production bundle
npm run typecheck
```

Requires network access on first load: the token list comes from the live feed
and icons are fetched from the Switcheo icon repository.

## What it does

- **Live pricing.** Fetches `interview.switcheo.com/prices.json` and derives the
  tradable token list from it. Tokens without a usable price are omitted, as the
  brief permits.
- **Searchable token picker.** A native `<dialog>` listing all 32 priced tokens
  with icon, USD price and your holding; type to filter. The token selected on
  the other side is shown disabled.
- **Live quote.** Rate, 0.30% fee, minimum received after slippage, and the USD
  value of both legs, all recomputed as you type.
- **Slippage control.** 0.10 / 0.50 / 1.00%, which feeds the minimum-received line.
- **Flip button** that reverses the pair and carries the quoted output across as
  the new input.
- **MAX button** that fills the full balance.
- **Validation** with inline messages (below).
- **Simulated settlement** — 1.4s latency, a spinner, then a success receipt or
  a failure banner.
- **Light and dark themes** following the OS, responsive to 375px, and
  `prefers-reduced-motion` respected.

## Structure

```
src/
├── lib/            pure logic — no React, no I/O, all unit-tested
│   ├── tokens.ts       feed normalisation, icon resolution, search
│   ├── validation.ts   the full validation state machine
│   ├── swap.ts         rate, fee, slippage maths
│   └── format.ts       display formatting
├── api/
│   ├── prices.ts       the one real network call
│   └── swap.ts         mocked settlement backend
├── hooks/
│   ├── useTokens.ts        load + abort on unmount
│   └── useMockBalances.ts  deterministic pretend wallet
└── components/
    ├── SwapForm.tsx    form state and orchestration
    ├── TokenSelect.tsx searchable modal picker
    └── TokenIcon.tsx   icon with monogram fallback
```

The split is deliberate: everything in `lib/` is a pure function, so the rate
maths and every validation rule are tested directly without rendering anything
or mocking a network. `api/` is the only place that knows about I/O, so pointing
the app at a real backend is a one-file change.

## Validation

Each rule is a named `ValidationReason`, not a loose string, so the tests assert
on behaviour rather than on copy.

| Input | Message |
|---|---|
| empty | Enter an amount. |
| `abc`, `1,5`, `1e5`, `0x10`, `-1` | Enter a valid number. |
| `0` | Amount must be greater than zero. |
| more than 8 decimals | Up to 8 decimal places. |
| more than your balance | Insufficient {TOKEN} balance. |
| worth less than $0.01 | Minimum swap value is $0.01. |
| same token both sides | Choose a different token to receive. |

Three decisions behind that table:

**Check order is part of the design.** Rules run from "hasn't finished typing"
to "has made a mistake", so a half-filled form never flashes *Insufficient
balance* at someone who has typed nothing. There are tests pinning the ordering.

**Errors wait for blur.** Nothing turns red while you are mid-keystroke. Until
then the submit button carries the message — it reads *Enter an amount* or
*Insufficient ETH* rather than sitting greyed out with no explanation.

**Impossible keystrokes are refused, ambiguous ones are not.** Letters never
enter the field. But `""`, `"0."` and `"."` are all legal intermediate states of
a number a user is still typing, so they are accepted and judged on blur.

**The quote stays visible while invalid.** If you ask for more than you hold,
the error appears *and* the quote still shows what that trade would return.
Blanking the panel would hide the very information needed to fix the input.

## Notes on the data

Two things about the feed that shape the code:

**It contains duplicate currencies.** USDC appears four times and BUSD twice,
with different prices — USDC ranges from 0.9898 to 1.0000. Rendering the feed
as-is would list the same token four times and make the displayed rate depend on
array order. `toTokenList` keeps the most recent quote per currency, breaking
exact-timestamp ties in favour of the later row.

**Five tickers are spelled differently in the icon repository.** The feed
upper-cases the liquid-staking prefix (`STATOM`, `STOSMO`, `STLUNA`, `STEVMOS`,
`RATOM`) while the icon repo does not (`stATOM`, `stOSMO`, …). Since raw.githubusercontent
is case-sensitive, the obvious URL 404s for exactly those five. There is a small
override map, and with it all 32 priced tokens resolve to a real icon —
`TokenIcon` still falls back to a coloured monogram, because the feed is live
and can add a token the icon repo has never seen.

**The feed is a fixed snapshot from August 2023.** The summary panel reports the
quote age honestly ("Price updated 3 years ago") rather than implying the
numbers are current.

## Assumptions

- **No wallet integration.** Balances are derived from a hash of the ticker, so
  they are stable across reloads (a random balance that changed every render
  would make the form impossible to reason about). Without balances the most
  important validation rule and the MAX button have nothing to act on.
- **The 0.30% fee is invented.** The brief has no fee model, but a swap form
  where output is exactly input × rate isn't a swap form. It is declared as a
  named constant in `lib/swap.ts` rather than buried in a component.
- **Settlement is mocked**, as the brief permits — 1.4s latency behind the same
  async, cancellable, rejectable interface a real endpoint would have. It fails
  15% of the time on purpose: a submit path that can only succeed leaves the
  error state unbuilt and unseen.

## Known limits

**Amounts are `number`.** A production swap would hold balances as integer base
units or a decimal type, because binary floats cannot represent every decimal
amount exactly and errors compound across a trade. Within a display-only
exercise with an 8-decimal input cap this is safe, and formatted values are
never parsed back into arithmetic — but it is the first thing I would change
before this touched real funds.

**The quote does not refresh.** Prices are fetched once. A real swap would poll
or subscribe, and re-validate the quote before submitting — the `minimum
received` line exists precisely because the rate can move between quote and
settlement.

**No integration tests.** The pure logic is well covered; component behaviour was
verified manually across both themes, mobile and desktop. Testing Library over
`SwapForm` would be the next addition.

## One bug worth mentioning

The token dialog originally could not be closed with Escape. `<input
type="search">` natively consumes Escape to clear its own value and stops it
propagating, so the `<dialog>` never received the `cancel` event while the search
box had focus — leaving keyboard users with no way out of the modal. It now
handles Escape explicitly. It is a good example of why the platform's free
behaviour still needs checking.
