import React from 'react';

/**
 * Editorial-brutalist Card: a flat surface with a hard 1px rule; the
 * `med` elevation uses the canonical `.card-hard` (2px ink border +
 * hard offset shadow). Interactive cards lift their shadow on hover
 * and sink 2px on press, so a tap has visible feedback.
 */
export function Card({
  children,
  className = '',
  hover = false,
  interactive = false, // Backward-compatible alias for hover
  elevation = 'none', // 'none' | 'low' | 'med'
  tint = 'neutral', // kept for call-site compatibility; unused visually
  layout = false,
  layoutId,
  style,
  ...props
}) {
  const isInteractive = hover || interactive;

  const elevationStyles = {
    none: 'border border-line',
    low: 'border border-line',
    med: 'card-hard',
  };

  return (
    <div
      className={`bg-surface rounded-sm p-5 sm:p-6 ${elevationStyles[elevation] || elevationStyles.low} relative text-text ${
        isInteractive ? 'transition-all duration-150 hover:shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer' : ''
      } ${className}`}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={`space-y-1.5 pb-4 ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '', ...props }) {
  return (
    <h3
      className={`text-base sm:text-lg font-display text-text tracking-wide ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '', ...props }) {
  return (
    <p className={`text-xs sm:text-sm text-muted leading-relaxed ${className}`} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '', ...props }) {
  return (
    <div className={`${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '', ...props }) {
  return (
    <div
      className={`pt-4 mt-4 border-t border-line flex items-center justify-between gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
