import React from 'react';
import { Loader2 } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations } from '../../motion/tokens.js';

/**
 * Calm, accessible Button (Lentic redesign):
 * - Every button is a FULL PILL (rounded-full).
 * - Primary is solid INK: near-black in light mode, white in dark mode.
 *   The only colour accent is the slate blue, used sparingly elsewhere.
 * - Secondary is a white pill with a thin light-grey border.
 * - Danger is muted red text + thin border only, never a solid fill.
 * - No magnetic hover, no rising fill layer — hover is a soft colour
 *   change and a slightly deeper shadow only.
 * - Gentle press feedback (scale 0.98) with a slow spring.
 * - Layout-stable crossfade for the loading spinner.
 */
export default function Button({
  children,
  type = 'button',
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success'
  size = 'md', // 'xs' | 'sm' | 'md' | 'lg'
  loading = false,
  disabled = false,
  fullWidth = false,
  iconLeft,
  iconRight,
  className = '',
  onClick,
  ...props
}) {
  const baseStyles =
    'relative inline-flex items-center justify-center font-semibold tracking-tight rounded-full overflow-hidden transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer';

  const variants = {
    primary:
      'bg-ink text-ink-foreground shadow-low hover:shadow-med',
    secondary:
      'bg-surface hover:bg-surface-raised border border-border text-text shadow-none',
    outline:
      'bg-transparent hover:bg-surface-raised border border-border text-text hover:text-text',
    ghost:
      'bg-transparent hover:bg-surface-raised text-text-muted hover:text-text',
    danger:
      'bg-transparent hover:bg-danger/[0.07] border border-danger/30 text-danger',
    'danger-outline':
      'bg-transparent hover:bg-danger/[0.07] border border-border hover:border-danger/30 text-danger',
    success:
      'bg-ink text-ink-foreground shadow-low hover:shadow-med',
  };

  const sizes = {
    // min-h-11 (44px) on mobile so every tap target meets the minimum;
    // desktop keeps the original compact heights.
    xs: 'text-xs px-2.5 py-1 min-h-11 sm:min-h-[30px] gap-1',
    sm: 'text-xs px-3 py-1.5 min-h-11 sm:min-h-[36px] gap-1.5',
    md: 'text-xs sm:text-sm px-4 py-2 min-h-11 sm:min-h-[42px] gap-2',
    lg: 'text-sm sm:text-base px-5 py-2.5 min-h-12 gap-2.5',
  };

  return (
    <m.button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      onClick={onClick}
      whileTap={{ scale: 0.98, transition: springs.calm }}
      className={`
        ${baseStyles}
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {/* Button Content with smooth crossfade on loading */}
      <div className="relative z-10 inline-flex items-center justify-center gap-1.5">
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <m.div
              key="loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: durations.fast }}
              className="inline-flex items-center gap-1.5"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>{children}</span>
            </m.div>
          ) : (
            <m.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: durations.fast }}
              className="inline-flex items-center gap-1.5"
            >
              {iconLeft && <span className="shrink-0">{iconLeft}</span>}
              <span>{children}</span>
              {iconRight && <span className="shrink-0">{iconRight}</span>}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </m.button>
  );
}
