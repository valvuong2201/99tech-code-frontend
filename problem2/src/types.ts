/** A row as it arrives from the price feed. */
export interface PriceRow {
  currency: string;
  date: string;
  price: number;
}

/** A token the UI will show: has a name and a usable price. */
export interface Token {
  currency: string;
  /** USD reference price, always > 0 — priceless tokens never become a Token. */
  price: number;
  date: string;
  iconUrl: string;
}

export type SwapStatus =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'success'; from: string; to: string; sent: number; received: number }
  | { kind: 'error'; message: string };
