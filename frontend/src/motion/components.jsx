import React, { useEffect, useRef } from 'react';
import { m, useMotionValue, useTransform, useInView, animate } from 'motion/react';
import { fadeUp, fadeIn, scaleIn, staggerContainer, listItem } from './variants.js';
import { durations, easings } from './tokens.js';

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

  return (
    <div className={`progress-bar-container ${className}`}>
      <m.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.4, ease: easings.premium }}
        className={`progress-bar-fill ${tone === 'amber' ? 'amber' : ''}`}
      />
    </div>
  );
}
