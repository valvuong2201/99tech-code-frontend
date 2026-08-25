/**
 * Three implementations of sum_to_n. See README.md for the complexity
 * comparison and benchmarks.
 *
 * Negative n mirrors the positive case: sum_to_n(-5) === -15, so
 * sum_to_n(-n) === -sum_to_n(n) holds for all n.
 */

function assertInteger(n) {
  if (!Number.isSafeInteger(n)) {
    throw new TypeError(`sum_to_n expects a safe integer, received: ${n}`);
  }
}

// Math.sign(-0) is -0, which would break sign symmetry at zero.
const normalizeZero = (x) => (x === 0 ? 0 : x);

/** Closed form. O(1) time, O(1) space. */
var sum_to_n_a = function (n) {
  assertInteger(n);
  const sign = Math.sign(n);
  const m = Math.abs(n);
  // m * (m + 1) can exceed MAX_SAFE_INTEGER but is never rounded: it is always
  // even, and doubles in [2^53, 2^54) are spaced exactly 2 apart. See README.
  return normalizeZero((sign * (m * (m + 1))) / 2);
};

/** Iterative. O(n) time, O(1) space. */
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
 * Recursive, splitting the range in half. O(n) time, O(log n) stack.
 * Peeling one term at a time instead would overflow the stack around n = 10,000.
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
