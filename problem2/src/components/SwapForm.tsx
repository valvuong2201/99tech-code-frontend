import { useEffect, useMemo, useRef, useState } from 'react';
import type { SwapStatus, Token } from '../types';
import { quoteBreakdown, FEE_BPS } from '../lib/swap';
import { validateSwap, isAcceptableAmountKeystroke } from '../lib/validation';
import { formatAmount, formatUsd, formatRate, formatPercent, formatRelativeTime } from '../lib/format';
import { submitSwap, SwapFailedError } from '../api/swap';
import { TokenSelect } from './TokenSelect';
import { TokenIcon } from './TokenIcon';

interface Props {
  tokens: Token[];
  balances: Record<string, number>;
}

const SLIPPAGE_OPTIONS = [10, 50, 100] as const;

export function SwapForm({ tokens, balances }: Props) {
  const [fromToken, setFromToken] = useState<Token | null>(
    () => tokens.find((t) => t.currency === 'ETH') ?? tokens[0] ?? null,
  );
  const [toToken, setToToken] = useState<Token | null>(
    () => tokens.find((t) => t.currency === 'USDC') ?? tokens[1] ?? null,
  );
  const [rawAmount, setRawAmount] = useState('');
  const [slippageBps, setSlippageBps] = useState<number>(50);
  const [status, setStatus] = useState<SwapStatus>({ kind: 'idle' });
  /** Errors stay hidden until the field has been left or a submit attempted. */
  const [touched, setTouched] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const balance = fromToken ? (balances[fromToken.currency] ?? 0) : 0;

  const validation = useMemo(
    () => validateSwap({ rawAmount, fromToken, toToken, balance }),
    [rawAmount, fromToken, toToken, balance],
  );

  /**
   * The quote is shown for any parsable positive amount, even one that fails
   * validation — a user who typed more than they hold should still see what
   * that trade *would* return, rather than an empty panel next to the error.
   */
  const previewAmount = Number(rawAmount);
  const showQuote =
    fromToken !== null &&
    toToken !== null &&
    fromToken.currency !== toToken.currency &&
    Number.isFinite(previewAmount) &&
    previewAmount > 0;

  const breakdown = useMemo(
    () =>
      showQuote && fromToken && toToken
        ? quoteBreakdown(fromToken, toToken, previewAmount, slippageBps)
        : null,
    [showQuote, fromToken, toToken, previewAmount, slippageBps],
  );

  const busy = status.kind === 'submitting';
  const showError = touched && !validation.ok && validation.error.reason !== 'NO_TOKEN_SELECTED';

  const handleAmountChange = (next: string) => {
    // Reject the keystroke outright rather than accepting it and scolding the
    // user afterwards — but only for characters that can never become valid.
    if (!isAcceptableAmountKeystroke(next)) return;
    setRawAmount(next);
    if (status.kind !== 'idle') setStatus({ kind: 'idle' });
  };

  /** Swap the two sides, carrying the quoted output across as the new input. */
  const flip = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setRawAmount(breakdown ? trimForInput(breakdown.netReceived) : rawAmount);
    setStatus({ kind: 'idle' });
  };

  const setMax = () => {
    if (!fromToken) return;
    setRawAmount(trimForInput(balance));
    setTouched(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!validation.ok || !fromToken || !toToken || !breakdown) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus({ kind: 'submitting' });
    try {
      const receipt = await submitSwap(
        {
          from: fromToken,
          to: toToken,
          amount: validation.amount,
          expectedReceived: breakdown.netReceived,
        },
        controller.signal,
      );
      setStatus({
        kind: 'success',
        from: receipt.from,
        to: receipt.to,
        sent: receipt.sent,
        received: receipt.received,
      });
      setRawAmount('');
      setTouched(false);
    } catch (error) {
      if (controller.signal.aborted) return;
      setStatus({
        kind: 'error',
        message:
          error instanceof SwapFailedError
            ? error.message
            : 'Something went wrong. Please try again.',
      });
    }
  };

  return (
    <form className="swap-card" onSubmit={handleSubmit} noValidate>
      <header className="swap-card__header">
        <h1>Swap</h1>
        <fieldset className="slippage" disabled={busy}>
          <legend className="visually-hidden">Slippage tolerance</legend>
          <span className="slippage__label" id="slippage-label">
            Slippage
          </span>
          <div className="slippage__options" role="radiogroup" aria-labelledby="slippage-label">
            {SLIPPAGE_OPTIONS.map((bps) => (
              <button
                key={bps}
                type="button"
                role="radio"
                aria-checked={slippageBps === bps}
                className={`slippage__option${slippageBps === bps ? ' is-active' : ''}`}
                onClick={() => setSlippageBps(bps)}
              >
                {formatPercent(bps)}
              </button>
            ))}
          </div>
        </fieldset>
      </header>

      {/* ---------------------------------------------------------------- pay */}
      <div className={`panel${showError ? ' panel--invalid' : ''}`}>
        <div className="panel__top">
          <label className="panel__label" htmlFor="amount-input">
            You pay
          </label>
          {fromToken && (
            <span className="panel__balance">
              Balance: {formatAmount(balance)}
              <button type="button" className="max-button" onClick={setMax} disabled={busy || balance <= 0}>
                MAX
              </button>
            </span>
          )}
        </div>
        <div className="panel__row">
          <input
            id="amount-input"
            className="amount-input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={rawAmount}
            disabled={busy}
            onChange={(event) => handleAmountChange(event.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showError}
            aria-describedby={showError ? 'amount-error' : undefined}
          />
          <TokenSelect
            label="token to pay"
            tokens={tokens}
            selected={fromToken}
            balances={balances}
            disabledCurrency={toToken?.currency}
            onSelect={(token) => {
              // Selecting the token already on the other side flips the pair
              // rather than producing an invalid same-token state.
              if (token.currency === toToken?.currency) setToToken(fromToken);
              setFromToken(token);
            }}
          />
        </div>
        <div className="panel__bottom">
          <span className="panel__usd">
            {breakdown ? formatUsd(breakdown.usdValue) : fromToken ? formatUsd(0) : ''}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="flip-button"
        onClick={flip}
        disabled={busy || !fromToken || !toToken}
        aria-label="Swap the pay and receive tokens"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5 2v9M5 11 2.5 8.5M5 11l2.5-2.5M11 14V5M11 5l2.5 2.5M11 5 8.5 7.5"
            fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* ------------------------------------------------------------ receive */}
      <div className="panel panel--receive">
        <div className="panel__top">
          <span className="panel__label">You receive</span>
          {toToken && (
            <span className="panel__balance">
              Balance: {formatAmount(balances[toToken.currency] ?? 0)}
            </span>
          )}
        </div>
        <div className="panel__row">
          <output className="amount-input amount-input--readonly" aria-live="polite">
            {breakdown ? formatAmount(breakdown.netReceived) : '0'}
          </output>
          <TokenSelect
            label="token to receive"
            tokens={tokens}
            selected={toToken}
            balances={balances}
            disabledCurrency={fromToken?.currency}
            onSelect={(token) => {
              if (token.currency === fromToken?.currency) setFromToken(toToken);
              setToToken(token);
            }}
          />
        </div>
        <div className="panel__bottom">
          <span className="panel__usd">
            {breakdown ? formatUsd(breakdown.netReceived * (toToken?.price ?? 0)) : ''}
          </span>
        </div>
      </div>

      {showError && (
        <p className="form-error" id="amount-error" role="alert">
          <ErrorIcon />
          {validation.error.message}
        </p>
      )}

      {breakdown && fromToken && toToken && (
        <dl className="summary">
          <div className="summary__row">
            <dt>Rate</dt>
            <dd>{formatRate(fromToken.currency, toToken.currency, breakdown.rate)}</dd>
          </div>
          <div className="summary__row">
            <dt>Fee ({formatPercent(FEE_BPS)})</dt>
            <dd>
              {formatAmount(breakdown.feeAmount)} {toToken.currency}
            </dd>
          </div>
          <div className="summary__row">
            <dt>Minimum received</dt>
            <dd>
              {formatAmount(breakdown.minimumReceived)} {toToken.currency}
            </dd>
          </div>
          <div className="summary__row summary__row--muted">
            <dt>Price updated</dt>
            <dd>{formatRelativeTime(fromToken.date)}</dd>
          </div>
        </dl>
      )}

      <button type="submit" className="submit-button" disabled={busy || !validation.ok}>
        {busy ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Confirming swap…
          </>
        ) : (
          submitLabel(validation, fromToken, toToken)
        )}
      </button>

      <div aria-live="polite" className="status-region">
        {status.kind === 'success' && (
          <p className="banner banner--success">
            <span className="banner__pair">
              <TokenIcon token={{ currency: status.from, price: 1, date: '', iconUrl: iconOf(tokens, status.from) }} size={20} />
              <TokenIcon token={{ currency: status.to, price: 1, date: '', iconUrl: iconOf(tokens, status.to) }} size={20} />
            </span>
            Swapped {formatAmount(status.sent)} {status.from} for {formatAmount(status.received)}{' '}
            {status.to}.
          </p>
        )}
        {status.kind === 'error' && (
          <p className="banner banner--error" role="alert">
            <ErrorIcon />
            {status.message}
          </p>
        )}
      </div>
    </form>
  );
}

function submitLabel(
  validation: ReturnType<typeof validateSwap>,
  from: Token | null,
  to: Token | null,
): string {
  if (!from || !to) return 'Select tokens';
  if (validation.ok) return 'Swap';
  // The button restates the blocking problem so the primary control is never
  // just inertly greyed out with no explanation.
  switch (validation.error.reason) {
    case 'EMPTY_AMOUNT':
      return 'Enter an amount';
    case 'EXCEEDS_BALANCE':
      return `Insufficient ${from.currency}`;
    case 'SAME_TOKEN':
      return 'Select a different token';
    default:
      return 'Enter a valid amount';
  }
}

function iconOf(tokens: readonly Token[], currency: string): string {
  return tokens.find((t) => t.currency === currency)?.iconUrl ?? '';
}

/** Strip trailing zeros so the MAX/flip values look typed, not generated. */
function trimForInput(value: number): string {
  return String(Number(value.toFixed(8)));
}

function ErrorIcon() {
  return (
    <svg className="inline-icon" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 4.5v4.2M8 11.2v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
