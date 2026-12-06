import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { m, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'motion/react';
import { springs } from '../../motion/tokens.js';
import { emitShardBurst } from '../effects/ParticleCanvas.jsx';

/**
 * Floating scroll-to-top button with a live circular scroll-progress ring.
 * Appears smoothly after scrolling down on desktop and mobile.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 200, damping: 28 });
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      setVisible(window.scrollY > 260);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const unsubscribe = smoothProgress.on('change', (val) => {
      setProgress(val);
    });
    return () => unsubscribe();
  }, [smoothProgress]);

  const handleClick = (e) => {
    if (!shouldReduceMotion) {
      emitShardBurst(e.clientX, e.clientY, { count: 14 });
    }
    window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          key="back-to-top"
          initial={{ opacity: 0, scale: 0.7, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.7, y: 16 }}
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.92 }}
          transition={springs.snappy}
          onClick={handleClick}
          aria-label="Scroll back to top"
          title="Back to top"
          className="fixed bottom-5 right-5 z-40 w-11 h-11 rounded-full bg-surface/95 backdrop-blur-md border border-border shadow-med hover:border-primary/60 flex items-center justify-center text-text hover:text-primary cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
            viewBox="0 0 44 44"
          >
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="var(--border)"
              strokeWidth="2.2"
              opacity="0.45"
            />
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <ArrowUp className="w-4 h-4 relative z-10" />
        </m.button>
      )}
    </AnimatePresence>
  );
}
