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
  const count = useMotionValue(0);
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
      return;
    }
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
 * Like AnimatedNumber, but starts counting only when scrolled into view
 * (once). Use for landing stats and dashboard figures.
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
  const count = useMotionValue(0);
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
      return;
    }
    if (!inView) return;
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
