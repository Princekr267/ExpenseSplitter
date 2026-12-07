/**
 * Expense Splitter Central Motion Hub
 * Single source of truth for motion primitives, tokens, variants, and hooks.
 */

export {
  m,
  AnimatePresence,
  MotionConfig,
  LazyMotion,
  domAnimation,
  domMax,
  useReducedMotion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
} from 'motion/react';

export * from './tokens.js';
export * from './variants.js';
export { useHoverCapable } from './useHoverCapable.js';
export {
  Reveal,
  Stagger,
  AnimatedNumber,
  CountUp,
  TiltCard,
  ScrollProgressBar,
  SpotlightCard,
  AnimatedProgressBar,
} from './components.jsx';
