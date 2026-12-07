import React, { useEffect, useState } from 'react';
import { m, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { useHoverCapable } from '../../motion/useHoverCapable.js';

/**
 * Spring-driven cursor follower ring & soft ambient glow.
 * Zero React re-renders per mousemove via motion values; disabled on touch or reduced motion.
 *
 * calm (landing page only): smaller, fainter glow, lazier springs, a
 * smaller ring that grows less over interactive elements.
 */
export default function InteractiveCursor({ calm = false }) {
  const isHoverCapable = useHoverCapable();
  const shouldReduceMotion = useReducedMotion();

  const cursorX = useMotionValue(-200);
  const cursorY = useMotionValue(-200);

  const springConfig = calm
    ? { stiffness: 220, damping: 30, mass: 0.6 }
    : { stiffness: 360, damping: 28, mass: 0.45 };
  const ringX = useSpring(cursorX, springConfig);
  const ringY = useSpring(cursorY, springConfig);

  const glowSpring = calm
    ? { stiffness: 80, damping: 26, mass: 0.9 }
    : { stiffness: 120, damping: 24, mass: 0.8 };
  const glowX = useSpring(cursorX, glowSpring);
  const glowY = useSpring(cursorY, glowSpring);

  const [visible, setVisible] = useState(false);
  const [isPointerInteractive, setIsPointerInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !isHoverCapable || shouldReduceMotion) return;

    const handleMove = (e) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      setVisible((prev) => (prev ? prev : true));

      const target = e.target;
      if (target && typeof target.closest === 'function') {
        const interactive = Boolean(
          target.closest('button, a, select, input, textarea, [role="button"], [role="tab"], [data-cursor="interactive"]')
        );
        setIsPointerInteractive(interactive);
      }
    };

    const handleDown = () => setIsPressed(true);
    const handleUp = () => setIsPressed(false);
    const handleLeave = () => setVisible(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [isHoverCapable, shouldReduceMotion, cursorX, cursorY]);

  if (!isHoverCapable || shouldReduceMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {/* Soft ambient cursor glow */}
      <m.div
        style={{
          x: glowX,
          y: glowY,
          translateX: '-50%',
          translateY: '-50%',
          opacity: visible ? (calm ? 0.3 : 0.55) : 0,
        }}
        className={`fixed top-0 left-0 rounded-full bg-radial-cursor blur-2xl transition-opacity duration-300 ${
          calm ? 'w-56 h-56' : 'w-72 h-72'
        }`}
      />

      {/* Precision lagging ring */}
      <m.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: isPressed ? 0.8 : isPointerInteractive ? (calm ? 1.25 : 1.55) : 1,
          borderColor: isPointerInteractive ? 'var(--primary)' : 'rgba(8, 185, 141, 0.45)',
        }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="fixed top-0 left-0 w-7 h-7 rounded-full border-[1.5px] bg-primary/5 backdrop-blur-[1px]"
      />
    </div>
  );
}
