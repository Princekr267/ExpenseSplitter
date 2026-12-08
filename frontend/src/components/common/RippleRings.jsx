import React from 'react';

/**
 * <RippleMark> is the small wordmark ripple: three concentric rings
 * around a filled drop, for the navbar and footer logo. It stays —
 * it is the logo, not the water motif.
 *
 * <RippleRings> (the animated water motif — hero pond, Proof figure,
 * feature card, simulator add-bill rings) is RETIRED by the editorial
 * brutalism redesign: the water motif is gone, replaced by hard
 * rules, numbered tags and the ticker. The default export is kept as
 * a null stub only so existing imports (EmptyState.jsx) do not break
 * at build time — it renders nothing. The sibling worker should
 * remove the EmptyState usage; landing components no longer import
 * it at all.
 */
export function RippleMark({ size = 28, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.45" />
      <circle cx="14" cy="14" r="8" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.7" />
      <circle cx="14" cy="14" r="4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="14" cy="14" r="1.6" fill="currentColor" />
    </svg>
  );
}

export default function RippleRings() {
  return null;
}
