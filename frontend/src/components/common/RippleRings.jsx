import React, { useId } from 'react';

/**
 * <RippleRings>
 * The signature motif: a drop lands in still water and the rings
 * spread. Sculpted, not flat: 6–7 concentric HORIZONTALLY STRETCHED
 * (elliptical) rings, thin, spacing widening slightly outward, each
 * ring drawn with a soft white highlight on its upper edge and a
 * darker grey shadow on its lower edge so the rings read as embossed
 * 3-D water — the same dual-shadow language as the rest of the
 * neumorphic system (the --ripple-* tokens in index.css now derive
 * from the neu shadow colours). The centre is a small raised drop.
 * The outermost ring is cropped by the page edge where the graphic
 * sits against one.
 *
 * ALIVE, not a photo — and calm, like the Lentic reel: the drop drifts
 * down slowly and rests, while every ring runs the same slow 9s
 * emanate-and-fade cycle with a staggered phase (inline
 * animation-delay), so the rings read as one slow, continuous train
 * spreading from the drop, looping forever. No bounce, no squash, no
 * rebound — still water. Colours come from the --ripple-* tokens, so
 * dark mode follows automatically. Under prefers-reduced-motion the
 * animations are off and the rings sit still at their natural size.
 *
 * Used in the hero, the simulator's add-bill moment, the Proof section
 * and empty states — and nowhere else.
 *
 * Props:
 * - size: pixel WIDTH of the SVG (default 360); height follows the
 *   360:200 ellipse aspect
 * - rings: how many concentric rings (default 6)
 * - expanding: when true, renders slow expanding elliptical rings
 *   instead of the static ones (pair with a `key` that changes per
 *   event so it replays)
 * - className: extra classes for positioning
 *
 * <RippleMark> is the small wordmark ripple: three concentric rings
 * around a filled drop, for the navbar and footer logo.
 */
const ASPECT = 200 / 360;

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

export default function RippleRings({ size = 360, rings = 6, expanding = false, className = '' }) {
  const height = Math.round(size * ASPECT);
  // Unique gradient id per instance: several ripples share a page, and
  // a hardcoded id would duplicate it in the DOM. (useId returns e.g.
  // ":r0:" — colons stripped so the url(#...) reference stays plain.)
  const gradientId = useId().replace(/:/g, '');

  if (expanding) {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 grid place-items-center overflow-hidden rounded-[20px] ${className}`}
      >
        <span
          className="ripple-expand block rounded-full border-2"
          style={{ width: size, height: size * ASPECT, borderColor: 'var(--ripple-ring)' }}
        />
        <span
          className="ripple-expand absolute block rounded-full border-2"
          style={{
            width: size * 0.66,
            height: size * ASPECT * 0.66,
            borderColor: 'var(--ripple-ring)',
            animationDelay: '0.25s',
          }}
        />
      </span>
    );
  }

  const cx = 180;
  const cy = 100;
  // Ring radii widen slightly outward, like real ripples.
  const radii = Array.from({ length: rings }, (_, i) => {
    const t = rings === 1 ? 1 : i / (rings - 1);
    return 26 + t * t * 118 + t * 26;
  });
  // One shared cycle for the whole motif (see rippleRingEmanate /
  // rippleDropCalm in index.css). Ring i starts 1.08s after the drop
  // settles, then each following ring is one step later in the cycle, so
  // the rings spread outward in sequence and loop as a slow train. The
  // delay can be negative (ring already mid-cycle) or positive for the
  // innermost ring (waits at the 0% keyframe, invisible, until the
  // drop settles — `both` fill mode in the class handles both cases).
  const CYCLE = 9;
  const DROP_LANDS_AT = 1.08; // ~12% of the cycle

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 360 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor="var(--ripple-highlight)" />
          <stop offset="55%" stopColor="var(--ripple-ring)" />
          <stop offset="100%" stopColor="var(--ripple-drop)" />
        </radialGradient>
      </defs>

      {radii.map((rx, i) => {
        const ry = rx * 0.42;
        const fade = 1 - (i / radii.length) * 0.55;
        return (
          <g
            key={rx}
            className="ripple-ring-anim"
            style={{ animationDelay: `${DROP_LANDS_AT - (i * CYCLE) / rings}s` }}
          >
            {/* Lower-edge shadow: the same ellipse, nudged down. */}
            <ellipse
              cx={cx}
              cy={cy + 2}
              rx={rx}
              ry={ry}
              stroke="var(--ripple-shadow)"
              strokeOpacity={0.35 * fade}
              strokeWidth="2"
            />
            {/* Upper-edge highlight: the same ellipse, nudged up. */}
            <ellipse
              cx={cx}
              cy={cy - 1.5}
              rx={rx}
              ry={ry}
              stroke="var(--ripple-highlight)"
              strokeOpacity={0.8 * fade}
              strokeWidth="1.5"
            />
            {/* The ring itself. */}
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              stroke="var(--ripple-ring)"
              strokeOpacity={0.55 * fade}
              strokeWidth="2"
            />
          </g>
        );
      })}

      {/* Centre drop: a small raised pebble with a soft shadow. The
          shadow stays still on the water; the pebble itself drifts down
          slowly, rests, and fades (rippleDropCalm in index.css). */}
      <ellipse cx={cx} cy={cy + 7} rx="11" ry="3.5" fill="var(--ripple-shadow)" fillOpacity="0.3" />
      <g className="ripple-drop-anim">
        <circle cx={cx} cy={cy} r="7" fill={`url(#${gradientId})`} />
        <circle cx={cx - 2} cy={cy - 2.5} r="2" fill="var(--ripple-highlight)" fillOpacity="0.9" />
      </g>
    </svg>
  );
}
