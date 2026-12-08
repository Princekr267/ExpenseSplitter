import React from 'react';
import { Loader2 } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations } from '../../motion/tokens.js';

/**
 * Neumorphic Button:
 * - Every button is a FULL PILL (rounded-full), raised from the ground
 *   by dual shadows — no borders, no solid fills.
 * - Primary is a SLATE-TINTED raised fill (soft accent tint + dual
 *   shadow), so it stays identifiable without breaking the
 *   neumorphic illusion. The old solid-black ink pill is gone.
 * - Secondary is the same colour as the ground, raised.
 * - Danger is muted red text only, never a solid fill.
 * - Tactile feedback: hover lifts the shadow a touch; :active flips
 *   raised -> inset so the button visibly SINKS into the surface,
 *   with a 1px translate. 180ms ease-out. The :active state (not
 *   hover alone) drives the feedback so touch devices get it too.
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
    'neu-btn relative inline-flex items-center justify-center font-semibold tracking-tight overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-none';

  const variants = {
    primary: 'neu-btn-primary',
    secondary: '',
    outline: 'neu-btn-ghost',
    ghost: 'neu-btn-ghost',
    danger: 'neu-btn-danger',
    'danger-outline': 'neu-btn-danger',
    success: 'neu-btn-primary',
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
      whileTap={{ scale: 0.98, transition: springs.snappy }}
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
