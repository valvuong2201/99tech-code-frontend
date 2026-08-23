import type { Token } from '../types';

/**
 * Mock swap backend.
 *
 * The brief explicitly permits simulating the backend, so this resolves after
 * a delay instead of hitting a service. It is kept behind the same async,
 * cancellable, can-reject interface a real endpoint would have, so swapping in
 * a real `fetch` is a change to this file only.
 *
 * It fails occasionally on purpose: a submit button that can only ever succeed
 * leaves the error path untested and unseen, and a swap form that cannot show
 * a failed transaction is not finished.
 */

const LATENCY_MS = 1400;
const FAILURE_RATE = 0.15;

export interface SwapRequest {
  from: Token;
  to: Token;
  amount: number;
  expectedReceived: number;
}

export interface SwapReceipt {
  txHash: string;
  sent: number;
  received: number;
  from: string;
  to: string;
}

export class SwapFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SwapFailedError';
  }
}

export async function submitSwap(
  request: SwapRequest,
  signal?: AbortSignal,
): Promise<SwapReceipt> {
  await delay(LATENCY_MS, signal);

  if (Math.random() < FAILURE_RATE) {
    throw new SwapFailedError(
      'The swap could not be completed. Prices may have moved — please try again.',
    );
  }

  return {
    txHash: randomTxHash(),
    sent: request.amount,
    received: request.expectedReceived,
    from: request.from.currency,
    to: request.to.currency,
  };
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

function randomTxHash(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `0x${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}
