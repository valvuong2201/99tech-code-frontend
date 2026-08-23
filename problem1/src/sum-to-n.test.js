const test = require('node:test');
const assert = require('node:assert/strict');
const { sum_to_n_a, sum_to_n_b, sum_to_n_c } = require('./sum-to-n.js');

const implementations = { sum_to_n_a, sum_to_n_b, sum_to_n_c };

/** Deliberately naive oracle, used to cross-check the clever versions. */
const bruteForce = (n) => {
  let total = 0;
  const step = n < 0 ? -1 : 1;
  for (let i = step; n < 0 ? i >= n : i <= n; i += step) total += i;
  return total;
};

for (const [name, sum_to_n] of Object.entries(implementations)) {
  test(`${name}: worked example from the brief`, () => {
    assert.equal(sum_to_n(5), 15);
  });

  test(`${name}: identity and small cases`, () => {
    assert.equal(sum_to_n(0), 0);
    assert.equal(sum_to_n(1), 1);
    assert.equal(sum_to_n(2), 3);
    assert.equal(sum_to_n(3), 6);
    assert.equal(sum_to_n(100), 5050);
  });

  test(`${name}: negative inputs mirror the positive case`, () => {
    assert.equal(sum_to_n(-1), -1);
    assert.equal(sum_to_n(-5), -15);
    assert.equal(sum_to_n(-100), -5050);
  });

  test(`${name}: sum_to_n(-n) === -sum_to_n(n)`, () => {
    // Both zeros normalise to +0, so the identity holds at n = 0 too.
    assert.ok(Object.is(sum_to_n(0), 0), 'sum_to_n(0) must be +0, not -0');
    assert.ok(Object.is(sum_to_n(-0), 0), 'sum_to_n(-0) must be +0, not -0');
    for (let n = 1; n <= 200; n += 1) {
      assert.equal(sum_to_n(-n), -sum_to_n(n), `failed at n = ${n}`);
    }
  });

  test(`${name}: agrees with a brute-force oracle over a wide range`, () => {
    for (let n = -500; n <= 500; n += 1) {
      assert.equal(sum_to_n(n), bruteForce(n), `failed at n = ${n}`);
    }
  });

  test(`${name}: rejects non-integers`, () => {
    for (const bad of [1.5, NaN, Infinity, '5', null, undefined, {}]) {
      assert.throws(() => sum_to_n(bad), TypeError);
    }
  });

  test(`${name}: handles large n without overflowing or blowing the stack`, () => {
    // 1e6 terms: fatal for naive one-term-at-a-time recursion.
    assert.equal(sum_to_n(1_000_000), 500_000_500_000);
  });
}

test('closed form is exact right up to the top of the valid domain', () => {
  // 134_217_727 is the largest n whose triangular number is a safe integer.
  const n = 134_217_727;
  const result = sum_to_n_a(n);
  assert.ok(Number.isSafeInteger(result));
  assert.equal(result, 9_007_199_187_632_128);
  assert.equal(BigInt(result), (BigInt(n) * BigInt(n + 1)) / 2n);
});

test('the intermediate product never rounds, even above 2^53', () => {
  // Above n = 94_906_265 the intermediate m*(m+1) exceeds MAX_SAFE_INTEGER but
  // stays exact: doubles in [2^53, 2^54) are spaced 2 apart and the product of
  // consecutive integers is always even. Spot-checked against BigInt.
  for (let n = 94_906_260; n <= 134_217_727; n += 1_000_003) {
    assert.equal(BigInt(sum_to_n_a(n)), (BigInt(n) * BigInt(n + 1)) / 2n,
      `closed form rounded at n = ${n}`);
  }
});

test('all three implementations agree with each other', () => {
  for (let n = -1000; n <= 1000; n += 7) {
    assert.equal(sum_to_n_a(n), sum_to_n_b(n));
    assert.equal(sum_to_n_b(n), sum_to_n_c(n));
  }
});
