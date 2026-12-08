import React, { useState, useEffect, useRef } from 'react';

/**
 * <ClickRipple>
 * Global click effect, mounted once in App.jsx so it covers every route.
 * Every primary-button pointerdown spawns a soft neumorphic ring at the
 * click point: a small slate-tinted ring that expands and fades over
 * ~650ms. It never blocks or delays the click itself (pointer-events:
 * none, no preventDefault), never appears on right/middle click, caps
 * at a handful of concurrent ripples, and is fully disabled under
 * prefers-reduced-motion (JS gate at mount + a CSS backstop so a
 * mid-session preference change is honoured too).
 *
 * This complements the existing press feedback on buttons and cards
 * (their :active inset sink) rather than replacing it: the press is
 * the tactile response, the ripple is the visible bloom at the point
 * of contact.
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
    <div aria-hidden="true" className="click-ripple-layer">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="click-ripple"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ))}
    </div>
  );
}
