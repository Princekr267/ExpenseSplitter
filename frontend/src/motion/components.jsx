import React, { useEffect, useRef } from 'react';
import { m, useMotionValue, useTransform, useInView, useReducedMotion, animate } from 'motion/react';
import { fadeUp, fadeIn, scaleIn, staggerContainer, listItem } from './variants.js';
import { durations, easings, entrance } from './tokens.js';

/**
 * <Reveal>
 * Lightweight declarative reveal component wrapping an element in motion.
 * Default: animates on mount. Pass inView to animate only when scrolled
 * into view instead (once, with a -60px viewport margin).
 */
export function Reveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  className = '',
  layout = false,
  inView = false,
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
      {...(inView
        ? { whileInView: 'visible', viewport: { once: true, margin: '-60px' } }
        : { animate: 'visible' })}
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
 * Defaults to the shared entrance stagger (staggerChildren 0.05s,
 * delayChildren 0.02s) from tokens.js.
 */
export function Stagger({
  children,
  staggerChildren = entrance.staggerChildren,
  delayChildren = entrance.delayChildren,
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
  const reduceMotion = useReducedMotion();
  // First mount renders the FINAL value — the counter used to start at
  // 0, so dashboard figures flashed ₹0 on every mount. Only later
  // value changes animate.
  const count = useMotionValue(numericVal);
  const prevRef = useRef(numericVal);
  const rounded = useTransform(count, (latest) => {
    return `${prefix}${latest.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  });

  useEffect(() => {
    // Reduced motion: render the final value instantly, no animation.
    if (reduceMotion) {
      count.set(numericVal);
      prevRef.current = numericVal;
      return;
    }
    if (prevRef.current === numericVal) return;
    prevRef.current = numericVal;
    const controls = animate(count, numericVal, {
      duration: durations.slow,
      ease: easings.premium,
    });
    return () => controls.stop();
  }, [numericVal, count, reduceMotion]);

  return <m.span className={className}>{rounded}</m.span>;
}

/**
 * <CountUp>
 * Counts up from 0 to the value once it has been scrolled into view
 * (once). This is the deliberate count-up animation from the tuning pass:
 * landing stats and dashboard figures animate up when they appear. The
 * 0 is only visible as the start of that animation, never as a flash on
 * an already-settled figure — AnimatedNumber covers that case instead.
 * Reduced motion renders the final value instantly.
 */
export function CountUp({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
  duration = 1.4,
}) {
  const numericVal = typeof value === 'number' ? value : parseFloat(value) || 0;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduceMotion = useReducedMotion();
  // Start at 0: the count-up runs once the figure scrolls into view.
  const count = useMotionValue(0);
  const prevRef = useRef(0);
  const rounded = useTransform(count, (latest) => {
    return `${prefix}${latest.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;
  });

  useEffect(() => {
    // Reduced motion: render the final value instantly, no animation
    // (and no waiting for scroll-into-view — the value is final).
    if (reduceMotion) {
      count.set(numericVal);
      prevRef.current = numericVal;
      return;
    }
    if (!inView) return;
    if (prevRef.current === numericVal) return;
    prevRef.current = numericVal;
    const controls = animate(count, numericVal, {
      duration,
      ease: easings.premium,
    });
    return () => controls.stop();
  }, [inView, numericVal, count, duration, reduceMotion]);

  return (
    <m.span ref={ref} className={className}>
      {rounded}
    </m.span>
  );
}

/**
 * <AnimatedProgressBar>
 * Clean horizontal progress meter.
 */
export function AnimatedProgressBar({
  percent = 0,
  tone = 'primary', // 'primary' | 'amber'
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const reduceMotion = useReducedMotion();

  return (
    <div className={`progress-bar-container ${className}`}>
      <m.div
        // Reduced motion: initial={false} renders the final width
        // instantly with no width animation.
        initial={reduceMotion ? false : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: easings.premium }}
        className={`progress-bar-fill ${tone === 'amber' ? 'amber' : ''}`}
      />
    </div>
  );
}
