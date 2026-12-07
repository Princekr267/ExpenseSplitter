/**
 * Motion Tokens: Springs, Durations, and Bezier Easings
 * Central source of truth for animations across Expense Splitter.
 *
 * Lentic conversion: slow and calm only. No snappy or bouncy springs —
 * every spring is soft, every duration is 400–700ms. Press feedback is
 * a gentle 0.98 scale, never a snap.
 */

export const springs = {
  // Soft: button presses, toggles, chips, quick feedback (was "snappy")
  snappy: {
    type: 'spring',
    stiffness: 200,
    damping: 28,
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
  fast: 0.2, // Micro-interactions (hover, active, icon swaps)
  base: 0.5, // Dropdowns, cards, reveals
  slow: 0.7, // Full-page transitions, bottom sheets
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
