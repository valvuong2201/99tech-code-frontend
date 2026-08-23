import { useTokens } from './hooks/useTokens';
import { useMockBalances } from './hooks/useMockBalances';
import { SwapForm } from './components/SwapForm';

export function App() {
  const state = useTokens();
  const balances = useMockBalances(state.status === 'ready' ? state.tokens : []);

  return (
    <main className="app">
      <div className="app__glow" aria-hidden="true" />

      {state.status === 'loading' && (
        <div className="swap-card swap-card--skeleton" aria-busy="true" aria-label="Loading prices">
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--panel" />
          <div className="skeleton skeleton--panel" />
          <div className="skeleton skeleton--button" />
        </div>
      )}

      {state.status === 'error' && (
        <div className="swap-card swap-card--error" role="alert">
          <h1>Prices unavailable</h1>
          <p>{state.message}</p>
          <button type="button" className="submit-button" onClick={state.reload}>
            Try again
          </button>
        </div>
      )}

      {state.status === 'ready' && <SwapForm tokens={state.tokens} balances={balances} />}

      <footer className="app__footer">
        <span>Prices from the Switcheo reference feed. Balances and settlement are simulated.</span>
      </footer>
    </main>
  );
}
