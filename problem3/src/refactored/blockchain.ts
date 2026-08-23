/**
 * Blockchain priority, extracted from the component.
 *
 * `getPriority` was a pure function of its argument — it closed over nothing —
 * yet it lived inside the component body and was rebuilt on every render.
 * At module scope it is allocated once, is trivially unit-testable, and can be
 * reused by any other view that needs the same ordering.
 */

/**
 * The set of chains with an explicit priority.
 *
 * `as const` gives us a real union type instead of the original `any`, so a
 * typo like 'Etherium' is a compile error rather than a silent -99.
 */
export const CHAIN_PRIORITY = {
  Osmosis: 100,
  Ethereum: 50,
  Arbitrum: 30,
  Zilliqa: 20,
  Neo: 20,
} as const;

export type KnownBlockchain = keyof typeof CHAIN_PRIORITY;

/** Priority assigned to any chain not listed above. */
export const UNKNOWN_PRIORITY = -99;

/**
 * A lookup instead of a switch: O(1), and adding a chain is a one-line data
 * change rather than a new control-flow branch.
 *
 * The parameter stays `string` because the value arrives from the network and
 * cannot be trusted to be a `KnownBlockchain` at runtime; the narrowing happens
 * here, at the boundary, exactly once.
 */
export function getPriority(blockchain: string): number {
  return blockchain in CHAIN_PRIORITY
    ? CHAIN_PRIORITY[blockchain as KnownBlockchain]
    : UNKNOWN_PRIORITY;
}

/** A chain is displayable if it has an explicitly assigned priority. */
export function isSupportedChain(blockchain: string): boolean {
  return getPriority(blockchain) > UNKNOWN_PRIORITY;
}
