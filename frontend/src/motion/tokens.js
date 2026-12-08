/**
 * Motion Tokens: Springs, Durations, and Bezier Easings
 * Central source of truth for animations across Expense Splitter.
 *
 * Neumorphism: tactile and immediate. Press feedback is a quick
 * 150-250ms sink (raised -> inset) with a slightly stiffer spring
 * than the old slow/calm Lentic motion — the UI must feel responsive
 * under the finger, on mouse AND touch. No snappy bounces, no
 * gimmicks: the feedback IS the interaction.
 */

export const springs = {
  // Tactile: button presses, toggles, chips, keys — quick sink (was
  // the slow "snappy" spring; stiffness raised for a firmer press).
  snappy: {
    type: 'spring',
    stiffness: 320,
    damping: 30,
    mass: 1,
  },
  // Smooth: card expansions, dialogs, segmented controls, tabs
  smooth: {
    type: 'spring',
    stiffness: 180,
    damping: 26,
    mass: 1,
  },
  // Gentle: floating sheets, tooltips, ambient indicators
  gentle: {
    type: 'spring',
    stiffness: 150,
    damping: 24,
    mass: 1,
  },
  // Calm: landing-page motion — slow, soft, no snap. Used for simulator
  // chips/buttons, bill rows and the ChaosToggle pill on the landing page.
  calm: {
    type: 'spring',
    stiffness: 170,
    damping: 26,
    mass: 1,
  },
};

export const durations = {
  fast: 0.18, // Micro-interactions (press, hover, icon swaps): 150-200ms
  base: 0.35, // Dropdowns, cards, reveals
  slow: 0.55, // Full-page transitions, bottom sheets
};

export const easings = {
  // Standard entrance easing (decelerating)
  easeOut: [0, 0, 0.2, 1],
  // Standard exit easing (accelerating, ~30% shorter)
  easeIn: [0.4, 0, 1, 1],
  // Custom cubic-bezier for premium reveals
  premium: [0.22, 1, 0.36, 1],
};

export const transitions = {
  snappy: { ...springs.snappy },
  smooth: { ...springs.smooth },
  gentle: { ...springs.gentle },
  fadeEnter: { duration: durations.base, ease: easings.easeOut },
  fadeExit: { duration: durations.fast, ease: easings.easeIn },
  reveal: { duration: durations.slow, ease: easings.premium },
};
