/**
 * Problem 1 — Three ways to sum to n (JavaScript)
 *
 * Input:  n - any integer
 * Output: the summation to n, i.e. sum_to_n(5) === 1 + 2 + 3 + 4 + 5 === 15
 *
 * ---------------------------------------------------------------------------
 * ASSUMPTIONS (the brief says "any integer", so the negative case needs a rule)
 * ---------------------------------------------------------------------------
 * 1. n < 0 sums *down* from -1 to n, mirroring the positive case:
 *       sum_to_n(-5) === -1 + -2 + -3 + -4 + -5 === -15
 *    This keeps the identity sum_to_n(-n) === -sum_to_n(n) true for all n.
 *    (The alternative reading — "an empty sum, so 0" — is also defensible;
 *    it is a one-line change in each function.)
 * 2. sum_to_n(0) === 0 (empty sum).
 * 3. Per the brief, the result is always < Number.MAX_SAFE_INTEGER, so no
 *    BigInt handling is required. Inputs are assumed to be safe integers;
 *    non-integers are rejected rather than silently producing nonsense.
 */

/**
 * JavaScript has two zeros, and `Object.is(-0, 0)` is false. `Math.sign(-0)`
 * is `-0`, so the closed form would otherwise return `-0` for `sum_to_n(-0)`
 * and break the identity `sum_to_n(-n) === -sum_to_n(n)` at n = 0. A summation
 * should only ever produce the positive zero, so every result is normalised.
 */
const normalizeZero = (x) => (x === 0 ? 0 : x);

/** Shared guard so all three implementations fail the same way. */
function assertInteger(n) {
  if (!Number.isSafeInteger(n)) {
    throw new TypeError(`sum_to_n expects a safe integer, received: ${n}`);
  }
}

/**
 * (a) Closed form — Gauss's formula.
 *
 * For n >= 0 the sum 1..n is n * (n + 1) / 2. For n < 0 we compute the
 * magnitude and flip the sign (see assumption 1).
 *
 * Time:  O(1)   — a fixed number of arithmetic operations.
 * Space: O(1)
 *
 * This is the implementation to ship.
 *
 * The obvious worry is that `m * (m + 1)` is formed before the halving, so the
 * intermediate is about twice the answer and can pass MAX_SAFE_INTEGER while
 * the answer itself still fits. No defensive rewrite is needed, and the reason
 * is worth stating rather than left to luck:
 *
 *   - The brief guarantees T(m) = m(m+1)/2 <= 2^53 - 1, so m(m+1) <= 2^54 - 2.
 *   - Doubles in [2^53, 2^54) are spaced exactly 2 apart, so every even
 *     integer in that range is exactly representable.
 *   - m(m+1) is a product of consecutive integers, hence always even.
 *   - Halving is a power-of-two scaling, which is also exact.
 *
 * So the product is never rounded anywhere in the valid domain. Verified
 * exhaustively against BigInt for every n from 94,906,265 (where the product
 * first passes 2^53) to 134,217,727 (the largest n with a safe T(n)).
 */
var sum_to_n_a = function (n) {
  assertInteger(n);
  const sign = Math.sign(n);
  const m = Math.abs(n);
  return normalizeZero((sign * (m * (m + 1))) / 2);
};

/**
 * (b) Iterative accumulation.
 *
 * The literal reading of the problem: walk every term and add it up.
 *
 * Time:  O(n)   — one addition per term.
 * Space: O(1)
 *
 * Slower than (a) but obviously correct, and it is the version that
 * generalises if the "term" ever stops being `i` (e.g. summing i * i).
 */
var sum_to_n_b = function (n) {
  assertInteger(n);
  let total = 0;
  if (n >= 0) {
    for (let i = 1; i <= n; i += 1) total += i;
  } else {
    for (let i = -1; i >= n; i -= 1) total += i;
  }
  return normalizeZero(total);
};

/**
 * (c) Recursive divide and conquer.
 *
 * sum(lo..hi) = sum(lo..mid) + sum(mid+1..hi). Splitting the range in half
 * rather than peeling one term at a time keeps the call stack at O(log n)
 * instead of O(n).
 *
 * Time:  O(n)      — every term is still visited once (2n-1 calls).
 * Space: O(log n)  — recursion depth.
 *
 * Naive recursion (`return n + sum_to_n(n - 1)`) is the more common answer
 * here, but it blows the call stack somewhere around n = 10_000 in V8, which
 * is well inside the problem's stated input range. JavaScript has no
 * guaranteed tail-call elimination, so the split is what makes recursion a
 * usable strategy at all.
 */
var sum_to_n_c = function (n) {
  assertInteger(n);
  if (n === 0) return 0;
  const rangeSum = (lo, hi) => {
    if (lo === hi) return lo;
    const mid = Math.floor((lo + hi) / 2);
    return rangeSum(lo, mid) + rangeSum(mid + 1, hi);
  };
  return normalizeZero(n > 0 ? rangeSum(1, n) : rangeSum(n, -1));
};

module.exports = { sum_to_n_a, sum_to_n_b, sum_to_n_c };
