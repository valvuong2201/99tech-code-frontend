import { useState } from 'react';
import type { Token } from '../types';

interface Props {
  token: Token;
  size?: number;
}

/**
 * Token icon with a monogram fallback.
 *
 * Every currently-priced ticker resolves to a real icon, but the feed is live
 * and can add tokens the icon repository has never heard of. A broken image
 * would be a visible defect, so an unresolvable icon degrades to a coloured
 * monogram instead.
 */
export function TokenIcon({ token, size = 28 }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className="token-icon token-icon--fallback"
        style={{ width: size, height: size, fontSize: size * 0.4, background: hueFor(token.currency) }}
        aria-hidden="true"
      >
        {token.currency.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      className="token-icon"
      src={token.iconUrl}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

/** Stable per-ticker colour so the fallback still reads as an identity. */
function hueFor(currency: string): string {
  let h = 0;
  for (let i = 0; i < currency.length; i += 1) h = (h * 31 + currency.charCodeAt(i)) % 360;
  return `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 40) % 360} 70% 45%))`;
}
