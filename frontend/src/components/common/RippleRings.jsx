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
 * HERO POND variant — the hero is the one place the water goes loud:
 * pass drops={[0.18, 0.5, 0.82]} bold cycle={6} cover and the motif
 * becomes a wide pond: three drops fall in sequence (staggered by a
 * third of the cycle each) and big, thicker, higher-contrast rings
 * sweep across the whole width on a faster 6s loop. The viewBox
 * widens to 720 so the rings stay full ellipses across a wide pond,
 * and cover scales the SVG to fill its box (cropped) instead of
 * fitting inside it. Every other usage keeps the calm single-drop
 * defaults.
 *
 * Used in the hero, the simulator's add-bill moment, the Proof section
 * and empty states — and nowhere else.
 *
 * Props:
 * - size: pixel WIDTH of the SVG (default 360); height follows the
 *   360:200 ellipse aspect (720:200 when drops is set)
 * - rings: how many concentric rings (default 6)
 * - expanding: when true, renders slow expanding elliptical rings
 *   instead of the static ones (pair with a `key` that changes per
 *   event so it replays)
 * - className: extra classes for positioning
 * - drops: fractions of the width where drops fall (hero pond);
 *   null = one calm centre drop
 * - bold: thicker, stronger rings and a bigger drop (hero pond)
 * - cycle: seconds per loop (default 9 calm, 6 for the hero pond)
 * - cover: scale to fill the box, cropped (hero pond)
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

export default function RippleRings({
  size = 360,
  rings = 6,
  expanding = false,
  className = '',
  drops = null,
  bold = false,
  cycle = 9,
  cover = false,
}) {
  // Wide viewBox for the hero pond so the rings stay full ellipses
  // across a wide band; the calm motif keeps the 360-wide viewBox.
  const viewWidth = drops ? 720 : 360;
  const height = Math.round((size * 200) / viewWidth);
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

  // Drop centres: one calm centre drop by default; the hero pond
  // spreads drops across the width so the whole surface is alive.
  const centres = drops ? drops.map((f) => f * viewWidth) : [viewWidth / 2];
  const cy = 100;
  // Ring radii widen slightly outward, like real ripples, scaled to
  // the viewBox width so the hero rings span the pond.
  const ringScale = viewWidth / 360;
  const radii = Array.from({ length: rings }, (_, i) => {
    const t = rings === 1 ? 1 : i / (rings - 1);
    return (26 + t * t * 118 + t * 26) * ringScale;
  });
  // One shared cycle for the whole motif (see rippleRingEmanate /
  // rippleDropCalm in index.css). Ring i starts 12% into the cycle,
  // just as the drop settles, then each following ring is one step
  // later, so the rings spread outward in sequence and loop as a slow
  // train. The delay can be negative (ring already mid-cycle) or
  // positive for the innermost ring (waits at the 0% keyframe,
  // invisible, until the drop settles — `both` fill mode in the class
  // handles both cases). With several drops, each drop's whole set is
  // staggered by one third of the cycle, so drops fall in sequence.
  const CYCLE = cycle;
  const DROP_LANDS_AT = CYCLE * 0.12; // ~12% of the cycle
  const stagger = CYCLE / centres.length;
  // Bold (hero pond) strokes and opacities: the rings must read at a
  // glance across a wide band, not whisper like the calm motif.
  const ringStroke = bold ? 3 : 2;
  const ringOpacity = bold ? 0.85 : 0.55;
  const hiStroke = bold ? 2 : 1.5;
  const hiOpacity = bold ? 1 : 0.8;
  const shOpacity = bold ? 0.5 : 0.35;

  return (
    <svg
      width={size}
      height={height}
      viewBox={`0 0 ${viewWidth} 200`}
      preserveAspectRatio={cover ? 'xMidYMid slice' : undefined}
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

      {centres.map((cx, j) =>
        radii.map((rx, i) => {
          const ry = rx * 0.42;
          const fade = 1 - (i / radii.length) * 0.55;
          return (
            <g
              key={`${cx}-${rx}`}
              className={bold ? 'ripple-ring-hero' : 'ripple-ring-anim'}
              style={{ animationDelay: `${DROP_LANDS_AT - (i * CYCLE) / rings + j * stagger}s` }}
            >
              {/* Lower-edge shadow: the same ellipse, nudged down. */}
              <ellipse
                cx={cx}
                cy={cy + 2}
                rx={rx}
                ry={ry}
                stroke="var(--ripple-shadow)"
                strokeOpacity={shOpacity * fade}
                strokeWidth={ringStroke}
              />
              {/* Upper-edge highlight: the same ellipse, nudged up. */}
              <ellipse
                cx={cx}
                cy={cy - 1.5}
                rx={rx}
                ry={ry}
                stroke="var(--ripple-highlight)"
                strokeOpacity={hiOpacity * fade}
                strokeWidth={hiStroke}
              />
              {/* The ring itself. */}
              <ellipse
                cx={cx}
                cy={cy}
                rx={rx}
                ry={ry}
                stroke="var(--ripple-ring)"
                strokeOpacity={ringOpacity * fade}
                strokeWidth={ringStroke}
              />
            </g>
          );
        }),
      )}

      {/* Centre drops: small raised pebbles with soft shadows. The
          shadow stays still on the water; the pebble itself drifts
          down slowly, rests, and fades (rippleDropCalm in index.css)
          — or, in the hero pond, falls from above in sequence
          (rippleDropFall). */}
      {centres.map((cx, j) => (
        <React.Fragment key={cx}>
          <ellipse cx={cx} cy={cy + 7} rx="11" ry="3.5" fill="var(--ripple-shadow)" fillOpacity="0.3" />
          <g
            className={bold ? 'ripple-drop-hero' : 'ripple-drop-anim'}
            style={bold ? { animationDelay: `${j * stagger}s` } : undefined}
          >
            <circle cx={cx} cy={cy} r={bold ? 9 : 7} fill={`url(#${gradientId})`} />
            <circle cx={cx - 2} cy={cy - 2.5} r={bold ? 2.5 : 2} fill="var(--ripple-highlight)" fillOpacity="0.9" />
          </g>
        </React.Fragment>
      ))}
    </svg>
  );
}
