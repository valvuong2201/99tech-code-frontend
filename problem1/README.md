# Problem 1 — Three ways to sum to n

Three unique JavaScript implementations of `sum_to_n(n)`, where
`sum_to_n(5) === 1 + 2 + 3 + 4 + 5 === 15`.

Solution: [`src/sum-to-n.js`](src/sum-to-n.js) · Tests: [`src/sum-to-n.test.js`](src/sum-to-n.test.js)

## Running

No dependencies — the test runner is Node's built-in one (Node 18+).

```bash
npm test        # 23 assertions across the three implementations
npm run bench   # rough timing comparison
```

## The three implementations

| | Approach | Time | Space | Notes |
|---|---|---|---|---|
| `sum_to_n_a` | Closed form (Gauss) | **O(1)** | O(1) | The one to ship |
| `sum_to_n_b` | Iterative accumulation | O(n) | O(1) | Obviously correct; generalises to other terms |
| `sum_to_n_c` | Recursive divide & conquer | O(n) | O(log n) | Recursion that survives large `n` |

Measured on Node 20, `n = 5,000,000`, mean of 20 runs:

```
sum_to_n_a      0.0027 ms/op
sum_to_n_b      3.5471 ms/op      ~1,300x slower
sum_to_n_c     44.8362 ms/op      ~16,000x slower
```

The gap is the point: (a) does a fixed three operations regardless of `n`,
(b) does `n` additions, and (c) does the same `n` additions plus ~2n function
calls, which is why it lands an order of magnitude behind (b) despite sharing
its asymptotic class.

## Assumptions

The brief says `n` is **any integer** but only defines the positive case, so
two decisions had to be made explicitly:

1. **Negative `n` sums downward**, mirroring the positive case:
   `sum_to_n(-5) === -1 + -2 + -3 + -4 + -5 === -15`. This preserves the
   identity `sum_to_n(-n) === -sum_to_n(n)` for every `n`. Treating negatives
   as an empty sum (`0`) is equally defensible — it is a one-line change in
   each function, and the tests document which reading is in force.
2. **`sum_to_n(0) === 0`** (the empty sum).

The brief also guarantees the result fits in `Number.MAX_SAFE_INTEGER`, so no
`BigInt` path is needed. Inputs are validated with `Number.isSafeInteger` and
non-integers throw a `TypeError` rather than silently returning `NaN`.

## Two details worth calling out

**Why the closed form needs no overflow guard.** `n * (n + 1) / 2` forms the
product *before* halving it, so the intermediate is roughly twice the answer
and passes `Number.MAX_SAFE_INTEGER` at `n = 94,906,265` — well before the
answer itself becomes unrepresentable at `n = 134,217,727`. The natural
reaction is to halve the even operand first. That turns out to be unnecessary,
and the reason is the interesting part:

- The brief guarantees `T(n) = n(n+1)/2 ≤ 2^53 - 1`, so `n(n+1) ≤ 2^54 - 2`.
- Doubles in `[2^53, 2^54)` are spaced exactly **2** apart, so every *even*
  integer in that interval is exactly representable.
- `n(n+1)` is a product of consecutive integers, so it is **always even**.
- Halving is a power-of-two scaling, which is exact.

The intermediate is therefore never rounded anywhere in the valid domain. I
checked this exhaustively against `BigInt` for all ~39 million inputs between
the two boundaries and found zero divergence, so the "clever" rewrite costs a
branch and two operations to buy nothing. The simple version ships, with the
argument written down so the next reader does not have to re-derive it.

**Recursion depth.** The usual recursive answer is `n + sum_to_n(n - 1)`,
which overflows V8's call stack at roughly `n = 10,000` — well inside the
range this problem admits, and JavaScript offers no guaranteed tail-call
elimination to save it. Splitting the range in half instead of peeling one
term at a time drops the depth from O(n) to O(log n), so `sum_to_n_c` handles
`n = 5,000,000` without issue. That is what makes recursion a viable third
strategy rather than a toy.

**Negative zero.** `Math.sign(-0)` is `-0`, so the closed form returned `-0`
for `sum_to_n(-0)` while the loop returned `+0` — and `Object.is(-0, 0)` is
false, which broke the sign-symmetry property under strict equality. All three
implementations normalise their result so a summation never produces `-0`.
