/**
 * Chain priority. Pure and dependency-free, so it lives at module scope rather
 * than being rebuilt inside the component on every render.
 */

export const CHAIN_PRIORITY = {
  Osmosis: 100,
  Ethereum: 50,
  Arbitrum: 30,
  Zilliqa: 20,
  Neo: 20,
} as const;

export type KnownBlockchain = keyof typeof CHAIN_PRIORITY;

export const UNKNOWN_PRIORITY = -99;

/** Takes `string`, not the union: the value arrives from the network untrusted. */
export function getPriority(blockchain: string): number {
  return blockchain in CHAIN_PRIORITY
    ? CHAIN_PRIORITY[blockchain as KnownBlockchain]
    : UNKNOWN_PRIORITY;
}

export function isSupportedChain(blockchain: string): boolean {
  return getPriority(blockchain) > UNKNOWN_PRIORITY;
}
