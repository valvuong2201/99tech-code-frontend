import { useEffect, useMemo, useRef, useState } from 'react';
import type { Token } from '../types';
import { filterTokens } from '../lib/tokens';
import { formatUsd } from '../lib/format';
import { TokenIcon } from './TokenIcon';

interface Props {
  tokens: readonly Token[];
  selected: Token | null;
  balances: Record<string, number>;
  /** Ticker that is selected on the other side, shown as unavailable. */
  disabledCurrency?: string;
  label: string;
  onSelect: (token: Token) => void;
}

/**
 * Token picker: a button that opens a searchable dialog.
 *
 * Uses a native `<dialog>` so focus trapping, Escape-to-close and the backdrop
 * come from the platform rather than from hand-rolled keyboard handling.
 */
export function TokenSelect({
  tokens,
  selected,
  balances,
  disabledCurrency,
  label,
  onSelect,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => filterTokens(tokens, query), [tokens, query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setQuery('');
      // Let the dialog paint before stealing focus, or Safari drops it.
      requestAnimationFrame(() => searchRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const choose = (token: Token) => {
    onSelect(token);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className={`token-trigger${selected ? '' : ' token-trigger--empty'}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={selected ? `${label}: ${selected.currency}. Change token` : `Select ${label}`}
      >
        {selected ? (
          <>
            <TokenIcon token={selected} size={24} />
            <span className="token-trigger__ticker">{selected.currency}</span>
          </>
        ) : (
          <span className="token-trigger__ticker">Select token</span>
        )}
        <svg className="token-trigger__chevron" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <dialog
        ref={dialogRef}
        className="token-dialog"
        aria-label={`Select ${label}`}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // A click on the backdrop lands on the dialog element itself.
          if (event.target === dialogRef.current) setOpen(false);
        }}
      >
        <header className="token-dialog__header">
          <h2>Select {label}</h2>
          <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close">
            <svg viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 3l8 8M11 3l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <input
          ref={searchRef}
          className="token-dialog__search"
          type="search"
          placeholder="Search by ticker"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // `type="search"` natively consumes Escape to clear the field and
            // stops it propagating, so the dialog never receives `cancel` while
            // this input has focus — leaving the modal unclosable by keyboard.
            // Escape must always dismiss a modal, so handle it explicitly.
            if (event.key === 'Escape') {
              event.preventDefault();
              setOpen(false);
            }
          }}
          aria-label="Search tokens"
        />

        <ul className="token-dialog__list" role="listbox" aria-label="Tokens">
          {results.map((token) => {
            const unavailable = token.currency === disabledCurrency;
            const balance = balances[token.currency] ?? 0;
            return (
              <li key={token.currency}>
                <button
                  type="button"
                  className="token-option"
                  role="option"
                  aria-selected={token.currency === selected?.currency}
                  disabled={unavailable}
                  title={unavailable ? 'Already selected on the other side' : undefined}
                  onClick={() => choose(token)}
                >
                  <TokenIcon token={token} size={32} />
                  <span className="token-option__main">
                    <span className="token-option__ticker">{token.currency}</span>
                    <span className="token-option__price">{formatUsd(token.price)}</span>
                  </span>
                  <span className="token-option__balance">
                    {balance > 0 ? formatUsd(balance * token.price) : ''}
                  </span>
                </button>
              </li>
            );
          })}
          {results.length === 0 && (
            <li className="token-dialog__empty">No token matches “{query}”.</li>
          )}
        </ul>
      </dialog>
    </>
  );
}
