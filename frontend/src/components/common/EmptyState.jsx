import React from 'react';
import { m } from 'motion/react';
import Button from './Button.jsx';
import RippleRings from './RippleRings.jsx';
import { springs } from '../../motion/tokens.js';

/**
 * Modern Empty State display with icon badge, title, description, and optional action.
 * Gentle fade entrance. With `ripple`, a quiet ripple ring sits behind
 * the icon — one drop, rings spread, then still.
 */
export default function EmptyState({
  icon,
  title,
  description,
  actionText,
  onAction,
  actionIcon,
  ripple = false,
  className = '',
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.smooth}
      className={`p-8 sm:p-12 rounded-2xl bg-surface border border-dashed border-border text-center flex flex-col items-center justify-center space-y-3.5 ${className}`}
    >
      {icon && (
        <div className="relative grid place-items-center mb-1">
          {ripple && (
            <span className="pointer-events-none absolute text-primary" aria-hidden="true">
              <RippleRings size={96} />
            </span>
          )}
          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springs.smooth}
            className="relative w-12 h-12 rounded-2xl bg-surface-raised border border-border flex items-center justify-center text-text-muted shadow-inner"
          >
            {icon}
          </m.div>
        </div>
      )}

      <div className="space-y-1 max-w-sm mx-auto">
        <h3 className="text-sm sm:text-base font-bold text-text tracking-tight">
          {title}
        </h3>
        {description && (
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actionText && onAction && (
        <div className="pt-2">
          <Button
            size="sm"
            variant="primary"
            onClick={onAction}
            iconLeft={actionIcon}
          >
            {actionText}
          </Button>
        </div>
      )}
    </m.div>
  );
}
