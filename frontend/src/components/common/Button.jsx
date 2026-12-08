import React from 'react';
import { Loader2 } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations } from '../../motion/tokens.js';

/**
 * Editorial-brutalist Button (styles live in index.css as `.btn`):
 * - Every button is a hard SQUARE (2px corners), 2px ink border, hard
 *   offset shadow. No pills, no soft shadows.
 * - Primary is a SOLID blaze-orange fill with dark ink text; secondary
 *   is the surface colour; danger is red text on the surface, never a
 *   solid fill.
 * - Tactile feedback: hover lifts (-1px, bigger shadow); :active sinks
 *   2px toward the shadow. Motion whileTap adds a 0.98 scale press.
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
    'btn relative items-center justify-center tracking-tight overflow-hidden focus:outline-none select-none';

  const variants = {
    primary: 'btn-primary',
    secondary: '',
    outline: 'btn-ghost',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
    'danger-outline': 'btn-danger',
    success: 'btn-primary',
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
      whileTap={{ scale: 0.98, transition: springs.press }}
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
