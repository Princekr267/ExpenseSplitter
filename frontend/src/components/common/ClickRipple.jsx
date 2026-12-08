import React, { useState, useEffect, useRef } from 'react';
import { m } from 'motion/react';

/**
 * <ClickRipple>
 * Global click effect, mounted once in App.jsx so it covers every route.
 * Every primary-button pointerdown spawns a crisp ACCENT square stamp
 * at the click point: a 2px blaze-orange square that expands and fades
 * over ~650ms (scale 1 -> 5, opacity 0.7 -> 0). No soft bloom, no
 * shadow. It never blocks or delays the click itself (pointer-events:
 * none, no preventDefault), never appears on right/middle click, caps
 * at 8 concurrent ripples, and is fully disabled under
 * prefers-reduced-motion (JS gate at mount).
 *
 * This complements the existing press feedback on buttons and cards
 * (their :active sink) rather than replacing it: the press is the
 * tactile response, the stamp is the visible mark at the point of
 * contact.
 */
const MAX_RIPPLES = 8;
const RIPPLE_LIFETIME_MS = 650;
let nextId = 0;

export default function ClickRipple() {
  const [ripples, setRipples] = useState([]);
  const timersRef = useRef(new Map());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    // Respect reduced motion: do not spawn ripples at all.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const spawn = (event) => {
      // Primary button only: ignore right-click and middle-click.
      if (event.button !== 0) return;
      const id = ++nextId;
      const ripple = { id, x: event.clientX, y: event.clientY };
      setRipples((prev) => [...prev.slice(-(MAX_RIPPLES - 1)), ripple]);
      const timer = setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
        timersRef.current.delete(id);
      }, RIPPLE_LIFETIME_MS);
      timersRef.current.set(id, timer);
    };

    window.addEventListener('pointerdown', spawn);
    return () => {
      window.removeEventListener('pointerdown', spawn);
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  if (ripples.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
    >
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="absolute block -translate-x-1/2 -translate-y-1/2"
          style={{ left: ripple.x, top: ripple.y }}
        >
          <m.span
            className="block h-3 w-3 border-2 border-accent"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 5, opacity: 0 }}
            transition={{ duration: RIPPLE_LIFETIME_MS / 1000, ease: 'easeOut' }}
          />
        </span>
      ))}
    </div>
  );
}
