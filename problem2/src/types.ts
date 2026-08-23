/** A single row as it arrives from the price feed. */
export interface PriceRow {
  currency: string;
  date: string;
  price: number;
}

/** A token we are prepared to show in the UI: it has a name and a usable price. */
export interface Token {
  /** Ticker as used by the price feed, e.g. "STOSMO". */
  currency: string;
  /** USD reference price. Always > 0 — priceless tokens never become a Token. */
  price: number;
  /** Timestamp of the quote that produced `price`. */
  date: string;
  /** Absolute URL of the token icon. */
  iconUrl: string;
}

export type SwapStatus =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'success'; from: string; to: string; sent: number; received: number }
  | { kind: 'error'; message: string };
