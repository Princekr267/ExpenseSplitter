import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  m,
  useMotionValue,
  useTransform,
  useScroll,
  useSpring,
  useReducedMotion,
  useInView,
  animate,
} from 'motion/react';
import { fadeUp, fadeIn, scaleIn, staggerContainer, listItem } from './variants.js';
import { durations, easings, springs } from './tokens.js';
import { useHoverCapable } from './useHoverCapable.js';

/**
 * <Reveal>
 * Lightweight declarative reveal component wrapping an element in motion.
 */
export function Reveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  className = '',
  layout = false,
  ...props
}) {
  const variantMap = {
    fadeUp,
    fadeIn,
    scaleIn,
    listItem,
  };

  const selectedVariant = variantMap[variant] || fadeUp;

  return (
    <m.div
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={selectedVariant}
      transition={delay ? { delay } : undefined}
      layout={layout}
      className={className}
      {...props}
    >
      {children}
    </m.div>
  );
}

/**
 * <Stagger>
 * Container for staggering children animations (e.g. list items, grids, pills).
 * Defaults to staggerChildren = 0.05s.
 */
export function Stagger({
  children,
  staggerChildren = 0.05,
  delayChildren = 0.02,
  className = '',
  ...props
}) {
  return (
    <m.div
      initial="hidden"
      animate="visible"
      exit="exit"
      custom={{ staggerChildren, delayChildren }}
      variants={staggerContainer}
      className={className}
      {...props}
    >
      {children}
    </m.div>
  );
}

/**
 * <AnimatedNumber>
 * Smooth physics/tween counter that animates numeric value transitions.
 */
export function AnimatedNumber({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
}) {
  const numericVal = typeof value === 'number' ? value : parseFloat(value) || 0;
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => {
    return `${prefix}${latest.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  });

  useEffect(() => {
    const controls = animate(count, numericVal, {
      duration: durations.slow,
      ease: easings.premium,
    });
    return () => controls.stop();
  }, [numericVal, count]);

  return <m.span className={className}>{rounded}</m.span>;
}

/**
 * <ScrollProgressBar>
 * Thin top progress indicator driven by scroll position with spring smoothing.
 */
export function ScrollProgressBar({ className = '' }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) return null;

  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX }}
      className={`fixed top-0 left-0 right-0 h-[2.5px] origin-left bg-gradient-to-r from-primary via-emerald-400 to-cyan-400 z-50 pointer-events-none ${className}`}
    />
  );
}

/**
 * <SpotlightCard>
 * Interactive surface card with cursor-reactive radial spotlight glow and subtle lift.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(8, 185, 141, 0.14)',
  hoverLift = true,
  ...props
}) {
  const isHoverCapable = useHoverCapable();
  const shouldReduceMotion = useReducedMotion();
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = useCallback(
    (e) => {
      if (!isHoverCapable || shouldReduceMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      setCoords({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      });
    },
    [isHoverCapable, shouldReduceMotion]
  );

  const handleMouseLeave = useCallback(() => {
    setCoords((prev) => ({ ...prev, active: false }));
  }, []);

  return (
    <m.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={isHoverCapable && hoverLift && !shouldReduceMotion ? { y: -3 } : undefined}
      transition={springs.smooth}
      className={`relative overflow-hidden bg-surface border border-border rounded-2xl shadow-low hover:border-primary/40 hover:shadow-med transition-colors duration-200 ${className}`}
      {...props}
    >
      {isHoverCapable && !shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-2xl transition-opacity duration-300"
          style={{
            opacity: coords.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, ${spotlightColor}, transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </m.div>
  );
}

/**
 * <AnimatedProgressBar>
 * Spring-animated horizontal progress meter with subtle sheen.
 */
export function AnimatedProgressBar({
  percent = 0,
  tone = 'primary', // 'primary' | 'amber'
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));

  return (
    <div className={`progress-bar-container ${className}`}>
      <m.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.65, ease: easings.premium }}
        className={`progress-bar-fill progress-shine ${tone === 'amber' ? 'amber' : ''}`}
      />
    </div>
  );
}

/**
 * <TiltCard>
 * Cursor-following 3D tilt for feature/how-it-works cards. Hover-capable
 * pointers only — on touch devices it renders as a plain card with a
 * press state, so nothing is hover-only.
 */
export function TiltCard({ children, className = '', maxTilt = 6, ...props }) {
  const isHoverCapable = useHoverCapable();
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(my, [0, 1], [maxTilt, -maxTilt]), springs.smooth);
  const rotateY = useSpring(useTransform(mx, [0, 1], [-maxTilt, maxTilt]), springs.smooth);

  const handleMove = useCallback(
    (e) => {
      if (!isHoverCapable || shouldReduceMotion || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      mx.set((e.clientX - rect.left) / rect.width);
      my.set((e.clientY - rect.top) / rect.height);
    },
    [isHoverCapable, shouldReduceMotion, mx, my]
  );

  const handleLeave = useCallback(() => {
    mx.set(0.5);
    my.set(0.5);
  }, [mx, my]);

  const interactive = isHoverCapable && !shouldReduceMotion;

  return (
    <div className="tilt-scene h-full">
      <m.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={interactive ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        whileTap={{ scale: 0.985 }}
        transition={springs.snappy}
        className={`h-full ${className}`}
        {...props}
      >
        {children}
      </m.div>
    </div>
  );
}

/**
 * <CountUp>
 * Like AnimatedNumber, but starts counting only when scrolled into view
 * (once). Use for landing stats and dashboard figures.
 */
export function CountUp({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
  duration = 0.9,
}) {
  const numericVal = typeof value === 'number' ? value : parseFloat(value) || 0;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => {
    return `${prefix}${latest.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  });

  useEffect(() => {
    if (!inView) return;
    const controls = animate(count, numericVal, {
      duration,
      ease: easings.premium,
    });
    return () => controls.stop();
  }, [inView, numericVal, count, duration]);

  return (
    <m.span ref={ref} className={className}>
      {rounded}
    </m.span>
  );
}
