import React from 'react';

/**
 * <RippleRings>
 * The signature motif of the Lentic-style conversion: one drop lands,
 * concentric rings spread, then it goes still. A quiet SVG — three thin
 * rings around a filled centre drop, in the water-blue primary.
 *
 * Used in exactly three places: the landing hero (static, large), the
 * simulator's add-bill moment (expanding, once), and empty states
 * (static, small). Nowhere else.
 *
 * Props:
 * - size: pixel width/height of the square SVG (default 180)
 * - expanding: when true, renders one ring with the slow ripple-expand
 *   animation instead of the static rings (pair with a `key` that changes
 *   per event so it replays)
 * - className: extra classes for positioning
 */
export default function RippleRings({ size = 180, expanding = false, className = '' }) {
  if (expanding) {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 grid place-items-center overflow-hidden rounded-2xl ${className}`}
      >
        <span className="ripple-expand block rounded-full border border-primary/50" style={{ width: size, height: size }} />
        <span
          className="ripple-expand absolute block rounded-full border border-primary/30"
          style={{ width: size * 0.7, height: size * 0.7, animationDelay: '0.18s' }}
        />
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="90" cy="90" r="26" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="90" cy="90" r="54" stroke="currentColor" strokeOpacity="0.13" strokeWidth="1" />
      <circle cx="90" cy="90" r="82" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
      <circle cx="90" cy="90" r="4" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}
