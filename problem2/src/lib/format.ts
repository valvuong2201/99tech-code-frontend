/**
 * Display helpers.
 *
 * All of these are for *rendering only*. Amounts are kept as `number` for
 * arithmetic and only stringified at the edge — the formatted value is never
 * parsed back and re-used in a calculation.
 *
 * (A production swap would hold amounts as integer base units or decimals
 * rather than floats; see README for why that is out of scope here.)
 */

/** Significant-figure formatting for token amounts, which span many magnitudes. */
export function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  // A dust amount would otherwise render as a misleading "0".
  if (abs < 0.000001) return '<0.000001';

  const decimals = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  return trimZeros(
    value.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    }),
  );
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value !== 0 && Math.abs(value) < 0.01) return '<$0.01';
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** "1 ETH = 1,234.5678 USDC" — the direction users read a rate in. */
export function formatRate(fromCurrency: string, toCurrency: string, rate: number): string {
  return `1 ${fromCurrency} = ${formatAmount(rate)} ${toCurrency}`;
}

export function formatPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

function trimZeros(formatted: string): string {
  return formatted.includes('.') ? formatted.replace(/\.?0+$/, '') : formatted;
}

/** Relative age of the price quote, e.g. "2 minutes ago". */
export function formatRelativeTime(iso: string, now = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return 'unknown';

  const seconds = Math.round((now - then) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, secondsPer] of units) {
    if (Math.abs(seconds) >= secondsPer) {
      return rtf.format(-Math.round(seconds / secondsPer), unit);
    }
  }
  return rtf.format(-seconds, 'second');
}
