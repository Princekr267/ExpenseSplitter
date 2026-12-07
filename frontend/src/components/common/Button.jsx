import React from 'react';
import { Loader2 } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { springs, durations } from '../../motion/tokens.js';

/**
 * Calm, accessible Button (Lentic conversion):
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
    'relative inline-flex items-center justify-center font-bold tracking-tight rounded-xl overflow-hidden transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer';

  const variants = {
    primary:
      'bg-primary text-primary-foreground shadow-low hover:bg-primary/90 hover:shadow-med',
    secondary:
      'bg-surface-raised hover:bg-surface border border-border text-text hover:border-border/80 shadow-none',
    outline:
      'bg-transparent hover:bg-surface-raised border border-border text-text hover:text-text',
    ghost:
      'bg-transparent hover:bg-surface-raised text-text-muted hover:text-text',
    danger:
      'bg-danger hover:bg-danger/90 text-danger-foreground shadow-low',
    'danger-outline':
      'bg-transparent hover:bg-danger/[0.07] border border-border hover:border-danger/30 text-danger',
    success:
      'bg-success hover:bg-success/90 text-success-foreground shadow-low',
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
