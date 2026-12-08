import React from 'react';
import { m } from 'motion/react';
import Button from './Button.jsx';
import { springs } from '../../motion/tokens.js';

/**
 * Editorial-brutalist Empty State: icon in a hard-bordered square,
 * display title, muted description, optional action. Gentle fade
 * entrance. With `ripple`, the icon sits in a dashed square frame
 * with a small mono "empty" label — the still-water mark, restyled
 * to the new language (no RippleRings).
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
  const iconWell = (
    <m.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springs.smooth}
      className="grid h-12 w-12 shrink-0 place-items-center rounded-sm border-2 border-line-strong bg-surface-2 text-muted"
    >
      {icon}
    </m.div>
  );

  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springs.smooth}
      className={`border border-line bg-surface p-8 sm:p-12 rounded-sm text-center flex flex-col items-center justify-center space-y-3.5 ${className}`}
    >
      {icon && (
        <div className="relative mb-1 flex flex-col items-center">
          {ripple ? (
            <>
              <div className="grid h-24 w-24 place-items-center border border-dashed border-line-strong">
                {iconWell}
              </div>
              <p className="running-label mt-2">empty</p>
            </>
          ) : (
            iconWell
          )}
        </div>
      )}

      <div className="space-y-1 max-w-sm mx-auto">
        <h3 className="text-sm sm:text-base font-display text-text tracking-wide">
          {title}
        </h3>
        {description && (
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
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
