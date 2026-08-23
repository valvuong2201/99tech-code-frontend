import { useEffect, useState } from 'react';
import { fetchTokens } from '../api/prices';
import type { Token } from '../types';

type State =
  | { status: 'loading' }
  | { status: 'ready'; tokens: Token[] }
  | { status: 'error'; message: string };

/**
 * Loads the token list once on mount.
 *
 * Aborts on unmount so a slow response cannot set state on a dead component,
 * and so React 18's StrictMode double-effect does not leave a request dangling.
 */
export function useTokens(): State & { reload: () => void } {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    fetchTokens(controller.signal)
      .then((tokens) => setState({ status: 'ready', tokens }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not load prices.',
        });
      });

    return () => controller.abort();
  }, [attempt]);

  return { ...state, reload: () => setAttempt((n) => n + 1) };
}
